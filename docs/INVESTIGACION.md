# Investigación teórica — SupportFlow

Este documento reúne la investigación conceptual que sustenta las decisiones técnicas tomadas en el desarrollo de SupportFlow: arquitectura cliente-servidor, REST, JWT, middleware, MongoDB, CRUD, Chart.js, generación de PDF, variables de entorno y seguridad en APIs. Cada apartado enlaza la teoría con su aplicación concreta en el proyecto.

## 1. Arquitectura cliente-servidor

La arquitectura cliente-servidor divide un sistema en dos roles: el **cliente**, que solicita servicios, y el **servidor**, que los provee, comunicándose mediante un protocolo bien definido (Coulouris et al., 2011). Esta separación permite que ambos componentes evolucionen de forma independiente siempre que se respete el contrato de comunicación.

SupportFlow lleva este principio un paso más allá al dividir el propio servidor en **dos servicios independientes** (`auth-api` e `incidents-api`), cada uno con su base de datos, sus dependencias y su ciclo de despliegue propio. Esto corresponde al patrón de **microservicios**, en el que cada servicio es responsable de un dominio de negocio acotado (autenticación de usuarios frente a gestión de incidencias) y se comunica con los demás mediante interfaces explícitas —en este caso, un JSON Web Token compartido— en lugar de acoplarse a nivel de código o de base de datos (Newman, 2021).

## 2. REST (Representational State Transfer)

REST es un estilo arquitectónico para sistemas distribuidos definido por Fielding (2000) en su disertación doctoral. Sus restricciones principales son: comunicación cliente-servidor sin estado (*stateless*), interfaz uniforme, uso de una capa de caché, sistema en capas y, opcionalmente, código bajo demanda. Una API que sigue REST expone **recursos** (por ejemplo, `incidencias` o `usuarios`) identificados por URLs y manipulados mediante los verbos HTTP estándar (`GET`, `POST`, `PUT`, `DELETE`), devolviendo representaciones del recurso — normalmente en JSON.

Ambas APIs de SupportFlow son *stateless*: ninguna petición depende de una sesión almacenada en el servidor, toda la información de identidad viaja en el token JWT de cada solicitud. Los recursos se organizan de forma predecible (`/api/incidencias`, `/api/incidencias/:id/comentarios`, `/api/usuarios/:id`) y cada verbo HTTP tiene un significado consistente con la semántica REST, lo que facilita que cualquier cliente (el frontend, Postman o una futura aplicación móvil) pueda predecir el comportamiento de la API sin necesidad de leer su implementación interna.

## 3. JSON Web Tokens (JWT)

JWT es un estándar abierto (RFC 7519) que define un formato compacto y autocontenido para transmitir información entre dos partes de forma segura y verificable mediante una firma digital (Jones, Bradley & Sakimura, 2015). Un JWT se compone de tres partes codificadas en Base64URL y separadas por puntos: encabezado (algoritmo de firma), carga útil (*claims*, es decir, los datos) y firma.

En SupportFlow, `auth-api` firma un JWT con el `id`, `nombre`, `email` y `rol` del usuario tras un login o registro exitoso. Ese mismo token se envía en la cabecera `Authorization: Bearer <token>` en cada petición hacia `incidents-api`, que lo verifica con la misma clave secreta (`JWT_SECRET`) sin necesidad de consultar la base de datos de usuarios ni de llamar a `auth-api`. Esta propiedad —la verificación **autocontenida**— es precisamente lo que permite que dos servicios completamente independientes compartan un mecanismo de identidad común sin acoplarse.

## 4. Middleware

En Express, un *middleware* es una función que tiene acceso al objeto de solicitud (`req`), al objeto de respuesta (`res`) y a la siguiente función en el ciclo solicitud-respuesta (`next`), y que puede ejecutar código, modificar `req`/`res`, finalizar el ciclo o pasar el control al siguiente middleware (OpenJS Foundation, 2024). Los middlewares permiten componer comportamientos transversales (autenticación, validación, logging, manejo de errores) sin mezclarlos con la lógica de negocio de cada ruta.

SupportFlow utiliza una cadena de middlewares en cada API: `helmet` (cabeceras de seguridad), `cors` (control de origen), `express-mongo-sanitize` (anti inyección NoSQL), `morgan` (logging), un middleware propio de métricas de rendimiento, límites de tasa (`express-rate-limit`), y finalmente los middlewares de negocio `authenticate` (verifica el JWT), `authorize(...roles)` (verifica el rol) y `validate` (revisa los resultados de `express-validator`). Al final de la cadena de rutas se registran `notFound` y `errorHandler`, que centralizan el manejo de errores de toda la aplicación.

## 5. MongoDB

MongoDB es una base de datos NoSQL orientada a documentos que almacena los datos en formato BSON (similar a JSON), organizados en colecciones sin un esquema rígido impuesto por el motor de base de datos (MongoDB Inc., 2024). Mongoose es una biblioteca de modelado de objetos (ODM) para Node.js que añade sobre MongoDB un esquema declarativo, validaciones, índices y middleware a nivel de documento.

SupportFlow aprovecha el modelo de documentos para **incrustar** los comentarios y el historial dentro de cada incidencia (`comentarios` e `historial` son arreglos de subdocumentos), evitando así consultas adicionales (*joins*) para mostrar el detalle completo de una incidencia — una decisión de modelado natural en documentos que se consultan siempre en conjunto (Chodorow, 2013). Cada modelo define índices (por ejemplo, índice de texto sobre `titulo`/`descripcion`/`folio` para búsquedas, e índices simples sobre `estado`, `prioridad`, `categoria` y las fechas) y validaciones declarativas (longitudes mínimas/máximas, enumeraciones, campos obligatorios) que se ejecutan antes de persistir cualquier documento.

## 6. CRUD

CRUD es el acrónimo de las cuatro operaciones básicas de persistencia de datos: **Create** (crear), **Read** (leer), **Update** (actualizar) y **Delete** (eliminar). En una API REST estas operaciones se mapean de forma natural a los verbos HTTP: `POST` para crear, `GET` para leer, `PUT`/`PATCH` para actualizar y `DELETE` para eliminar (Fielding, 2000).

La API de incidencias implementa un CRUD completo sobre el recurso `incidencia`, enriquecido con búsqueda de texto, filtros combinables (estado, prioridad, categoría, usuario asignado), ordenamiento configurable y paginación — capacidades habituales en cualquier CRUD de nivel productivo, más allá del CRUD mínimo académico. Adicionalmente, cada operación de actualización que modifica campos sensibles (estado, prioridad, responsable) genera automáticamente una entrada de auditoría en el arreglo `historial`, lo que convierte al CRUD en una fuente confiable de trazabilidad, no solo de estado actual.

## 7. Chart.js

Chart.js es una biblioteca de JavaScript de código abierto para dibujar gráficas mediante el elemento `<canvas>` del navegador, con soporte nativo para gráficas de líneas, barras, dona, área polar, entre otras (Chart.js contributors, 2024). Su modelo de configuración declarativo (un objeto `data` con `labels`/`datasets` y un objeto `options`) facilita separar la obtención de datos de su representación visual.

En SupportFlow, el módulo `js/charts.js` no contiene datos fijos: cada gráfica se alimenta con la respuesta real de `GET /api/metricas/resumen` (para el dashboard de negocio) y `GET /api/metricas/rendimiento` de ambas APIs (para el panel técnico), calculadas en el servidor mediante el *aggregation framework* de MongoDB. Esto asegura que las más de diez visualizaciones del dashboard reflejen siempre el estado actual de la base de datos y del tráfico de las APIs, en lugar de datos de muestra estáticos.

## 8. Generación de PDF

Los documentos PDF (*Portable Document Format*) permiten producir reportes con un diseño fijo e independiente de la plataforma que los visualice. En el ecosistema Node.js, `pdfkit` es una biblioteca que permite construir documentos PDF de forma programática, dibujando texto, formas y tablas directamente sobre un flujo (*stream*) que puede enviarse como respuesta HTTP (Swift & contributors, 2024).

`incidents-api` genera el reporte de incidencias completamente en el servidor: construye el logotipo, el encabezado con fecha de generación, tarjetas de resumen, una gráfica de distribución por estado dibujada con primitivas de `pdfkit` (rectángulos proporcionales), la tabla completa de incidencias filtradas y un pie de página con numeración, y transmite el resultado directamente al cliente mediante `document.pipe(res)` con la cabecera `Content-Disposition: attachment`, sin necesidad de escribir un archivo temporal en disco.

## 9. Variables de entorno

Las variables de entorno permiten separar la configuración de una aplicación (credenciales, cadenas de conexión, puertos, secretos) del código fuente, siguiendo el principio de **configuración externalizada** descrito en la metodología *Twelve-Factor App* (Wiggins, 2017). Esto evita *hardcodear* valores sensibles y permite que la misma base de código se ejecute en distintos entornos (desarrollo, pruebas, producción) simplemente cambiando el archivo de configuración.

En SupportFlow, cada API carga sus variables mediante `dotenv` desde un archivo `.env` (nunca incluido en el control de versiones, según `.gitignore`), documentado a través de un `.env.example` con valores de referencia. El módulo `config/env.js` de cada API valida al arrancar que las variables críticas (`MONGO_URI`, `JWT_SECRET`) estén definidas, fallando de inmediato (*fail-fast*) si falta alguna, en lugar de arrancar en un estado inconsistente.

## 10. Seguridad en APIs

La seguridad de una API REST abarca múltiples capas: autenticación (verificar quién hace la solicitud), autorización (verificar qué puede hacer), protección contra ataques comunes (inyección, XSS, fuerza bruta) y buenas prácticas de transporte y configuración. El proyecto *OWASP API Security Top 10* documenta los riesgos más frecuentes en APIs, entre ellos la autorización rota a nivel de objeto, la autenticación débil y la exposición excesiva de datos (OWASP Foundation, 2023).

SupportFlow atiende estos riesgos con controles concretos: `bcryptjs` para el hash irreversible de contraseñas (nunca se almacenan ni se transmiten en texto plano), JWT firmado y verificado en ambas APIs, middlewares `authenticate`/`authorize` en cada ruta protegida, `express-validator` para validar y sanear cada entrada, `express-mongo-sanitize` contra inyección de operadores de MongoDB, `helmet` para cabeceras HTTP seguras, `cors` restringido a una lista blanca de orígenes, `express-rate-limit` (con un límite más estricto en el endpoint de login para mitigar fuerza bruta) y DTOs que evitan exponer campos internos como el hash de la contraseña. En el frontend, todo contenido generado por el usuario (títulos, descripciones, comentarios) se escapa antes de insertarse en el DOM, mitigando ataques de *Cross-Site Scripting* (XSS).

---

## Referencias (formato APA 7.ª edición)

Chart.js contributors. (2024). *Chart.js documentation*. https://www.chartjs.org/docs/latest/

Chodorow, K. (2013). *MongoDB: The definitive guide* (2nd ed.). O'Reilly Media.

Coulouris, G., Dollimore, J., Kindberg, T., & Blair, G. (2011). *Distributed systems: Concepts and design* (5th ed.). Addison-Wesley.

Fielding, R. T. (2000). *Architectural styles and the design of network-based software architectures* [Doctoral dissertation, University of California, Irvine]. https://www.ics.uci.edu/~fielding/pubs/dissertation/top.htm

Jones, M., Bradley, J., & Sakimura, N. (2015). *JSON Web Token (JWT)* (RFC 7519). Internet Engineering Task Force. https://www.rfc-editor.org/rfc/rfc7519

MongoDB Inc. (2024). *MongoDB manual*. https://www.mongodb.com/docs/manual/

Newman, S. (2021). *Building microservices: Designing fine-grained systems* (2nd ed.). O'Reilly Media.

OpenJS Foundation. (2024). *Express.js — Using middleware*. https://expressjs.com/en/guide/using-middleware.html

OWASP Foundation. (2023). *OWASP API Security Top 10 (2023)*. https://owasp.org/API-Security/editions/2023/en/0x00-header/

Swift, D., & contributors. (2024). *PDFKit — A PDF generation library for Node.js*. https://pdfkit.org/

Wiggins, A. (2017). *The Twelve-Factor App*. https://12factor.net/
