# SupportFlow

Sistema de gestión de incidencias de soporte técnico compuesto por **dos APIs REST independientes** (autenticación y incidencias), una base de datos **MongoDB**, y un **frontend HTML/CSS/JavaScript** que consume ambas APIs para ofrecer inicio de sesión, registro, un dashboard con más de diez visualizaciones (Chart.js), CRUD completo de incidencias con comentarios e historial, gestión de usuarios y generación de reportes PDF corporativos.

Este repositorio corresponde a una práctica académica de desarrollo backend con Node.js, Express, MongoDB y JWT.

---

## Tabla de contenido

1. [Arquitectura](#arquitectura)
2. [Tecnologías](#tecnologías)
3. [Estructura de carpetas](#estructura-de-carpetas)
4. [Instalación y configuración](#instalación-y-configuración)
5. [Variables de entorno](#variables-de-entorno)
6. [Ejecución del proyecto](#ejecución-del-proyecto)
7. [Ejecución con Docker](#ejecución-con-docker)
8. [Datos de prueba (seed)](#datos-de-prueba-seed)
9. [Credenciales de demostración](#credenciales-de-demostración)
10. [Roles y permisos](#roles-y-permisos)
11. [Documentación de la API de autenticación](#api-de-autenticación-auth-api)
12. [Documentación de la API de incidencias](#api-de-incidencias-incidents-api)
13. [Seguridad implementada](#seguridad-implementada)
14. [Dashboard y reportes](#dashboard-y-reportes)
15. [Capturas sugeridas](#capturas-sugeridas)
16. [Conclusiones](#conclusiones)

---

## Arquitectura

SupportFlow sigue una arquitectura cliente-servidor con **dos microservicios REST completamente independientes**: cada uno tiene su propio `package.json`, sus propias dependencias, su propia base de datos MongoDB y su propio conjunto de middlewares de seguridad. No comparten código ni conexión a base de datos entre sí; únicamente comparten el valor de `JWT_SECRET` por variable de entorno, que es lo que le permite a `incidents-api` **verificar de forma independiente** los tokens emitidos por `auth-api` (patrón estándar en arquitecturas de microservicios).

```
                        ┌────────────────────────┐
                        │       Frontend          │
                        │  HTML + CSS + JS         │
                        │  (Bootstrap, Chart.js)   │
                        └────────────┬─────────────┘
                                     │ fetch() + JWT (Bearer)
                 ┌───────────────────┼────────────────────┐
                 ▼                                         ▼
   ┌─────────────────────────┐               ┌──────────────────────────┐
   │        auth-api          │               │      incidents-api        │
   │  Puerto 4001              │               │  Puerto 4002               │
   │  Login / Registro / JWT   │               │  CRUD incidencias          │
   │  Gestión de usuarios      │               │  Comentarios / historial   │
   │  Middleware / Roles       │               │  Métricas / Reportes PDF   │
   └────────────┬──────────────┘               └────────────┬───────────────┘
                │                                            │
                ▼                                            ▼
   MongoDB: supportflow_auth                     MongoDB: supportflow_incidents
```

Cada API sigue una **arquitectura por capas**:

```
routes → controllers → services → repositories → models
                ↑
         middlewares / validators / dtos / utils
```

- **routes**: define los endpoints HTTP y encadena middlewares de autenticación, autorización y validación.
- **controllers**: reciben la petición HTTP, delegan la lógica al service y responden en formato JSON estandarizado.
- **services**: contienen las reglas de negocio (permisos por rol, generación de historial, cálculo de métricas).
- **repositories**: encapsulan el acceso a Mongoose/MongoDB.
- **models**: esquemas de Mongoose con validaciones e índices.
- **dtos**: dan forma a la respuesta pública, evitando exponer campos sensibles (por ejemplo, el hash de contraseña).
- **middlewares**: autenticación JWT, autorización por rol, validación de entradas, manejo global de errores, límite de peticiones y métricas de rendimiento.

---

## Tecnologías

**Backend (ambas APIs)**

- Node.js 18+ / Express 4
- MongoDB + Mongoose 8
- JSON Web Tokens (`jsonwebtoken`)
- `bcryptjs` para hash de contraseñas
- `express-validator` para validación de entradas
- `helmet`, `cors`, `express-rate-limit`, `express-mongo-sanitize` para seguridad
- `morgan` para logging de peticiones HTTP
- `dotenv` para variables de entorno
- `pdfkit` (solo en `incidents-api`) para generación de reportes PDF en servidor

**Frontend**

- HTML5 + CSS3 + JavaScript (ES2020, sin framework ni build step)
- Bootstrap 5 y Bootstrap Icons (CDN)
- Chart.js 4 (CDN) para las visualizaciones del dashboard
- `fetch()` nativo para consumir ambas APIs REST

---

## Estructura de carpetas

```
SupportFlow/
├── README.md
├── docker-compose.yml
├── Dockerfile                  # Imagen del frontend (Nginx)
├── .dockerignore
├── .env.example                 # Variables para docker-compose (JWT_SECRET, FRONTEND_PORT)
├── docs/
│   └── INVESTIGACION.md
├── index.html
├── css/
│   └── styles.css
├── js/
│   ├── config.js          # Cliente HTTP (fetch) hacia ambas APIs
│   ├── data.js             # Adaptador entre las APIs y la interfaz
│   ├── charts.js           # Renderizado de gráficas con datos reales
│   ├── pdf.js               # Descarga del reporte PDF generado en el servidor
│   └── app.js                # Lógica de la interfaz (estado, eventos, vistas)
│
├── auth-api/
│   ├── package.json
│   ├── Dockerfile
│   ├── .dockerignore
│   ├── .env.example
│   └── src/
│       ├── config/            # env.js, database.js
│       ├── models/            # User.js
│       ├── dtos/               # user.dto.js
│       ├── repositories/       # user.repository.js
│       ├── services/           # auth.service.js, user.service.js, metrics.service.js
│       ├── controllers/        # auth.controller.js, user.controller.js, metrics.controller.js
│       ├── routes/             # auth.routes.js, user.routes.js, metrics.routes.js, index.js
│       ├── middlewares/        # authenticate, authorize, validate, errorHandler, notFound, requestMetrics, rateLimiters
│       ├── validators/         # auth.validator.js, user.validator.js
│       ├── utils/              # ApiError.js, asyncHandler.js, jwt.js, logger.js
│       ├── scripts/seed.js
│       ├── app.js
│       └── server.js
│
└── incidents-api/
    ├── package.json
    ├── Dockerfile
    ├── .dockerignore
    ├── .env.example
    └── src/
        ├── config/             # env.js, database.js
        ├── models/             # Incident.js, Counter.js
        ├── dtos/                # incident.dto.js
        ├── repositories/        # incident.repository.js
        ├── services/            # incident.service.js, metrics.service.js, performance.service.js, report.service.js
        ├── controllers/         # incident.controller.js, metrics.controller.js, report.controller.js
        ├── routes/              # incident.routes.js, metrics.routes.js, report.routes.js, index.js
        ├── middlewares/         # authenticate, authorize, validate, errorHandler, notFound, requestMetrics, rateLimiters
        ├── validators/          # incident.validator.js
        ├── utils/               # ApiError.js, asyncHandler.js, jwt.js, logger.js, pdfBuilder.js
        ├── scripts/seed.js
        ├── app.js
        └── server.js
```

---

## Instalación y configuración

### Requisitos previos

- [Node.js](https://nodejs.org/) 18 o superior
- [MongoDB](https://www.mongodb.com/try/download/community) corriendo localmente (`mongodb://127.0.0.1:27017`) o una cadena de conexión de MongoDB Atlas
- Un servidor estático para el frontend, por ejemplo la extensión **Live Server** de Visual Studio Code

### Pasos

1. **Clona o descarga** el proyecto.
2. Instala las dependencias de cada API por separado:

   ```bash
   cd auth-api
   npm install

   cd ../incidents-api
   npm install
   ```

3. Crea los archivos `.env` de cada API a partir de su plantilla:

   ```bash
   cd auth-api
   cp .env.example .env

   cd ../incidents-api
   cp .env.example .env
   ```

4. Asegúrate de que `JWT_SECRET` sea **exactamente el mismo valor** en ambos archivos `.env` (esto es lo único que enlaza a las dos APIs independientes).
5. Inicia MongoDB si lo usas localmente.
6. (Opcional pero recomendado) Ejecuta los scripts de siembra de datos — ver sección [Datos de prueba](#datos-de-prueba-seed).
7. Levanta ambas APIs (ver [Ejecución del proyecto](#ejecución-del-proyecto)).
8. Abre `index.html` con Live Server (o haciendo doble clic) para usar el frontend.

---

## Variables de entorno

### `auth-api/.env`

| Variable | Descripción | Valor por defecto |
|---|---|---|
| `NODE_ENV` | Entorno de ejecución | `development` |
| `PORT` | Puerto de escucha | `4001` |
| `MONGO_URI` | Cadena de conexión a MongoDB | `mongodb://127.0.0.1:27017/supportflow_auth` |
| `JWT_SECRET` | Secreto para firmar/verificar JWT (compartido con `incidents-api`) | — (obligatorio) |
| `JWT_EXPIRES_IN` | Tiempo de expiración del token | `1d` |
| `BCRYPT_SALT_ROUNDS` | Rondas de sal de bcrypt | `10` |
| `CORS_ORIGIN` | Orígenes permitidos, separados por coma | orígenes de Live Server |
| `RATE_LIMIT_WINDOW_MS` / `RATE_LIMIT_MAX` | Límite general de peticiones | `900000` / `300` |
| `LOGIN_RATE_LIMIT_WINDOW_MS` / `LOGIN_RATE_LIMIT_MAX` | Límite anti fuerza bruta en `/auth/login` | `600000` / `10` |
| `METRICS_BUFFER_SIZE` | Peticiones recientes guardadas en memoria para el panel de rendimiento | `200` |

### `incidents-api/.env`

| Variable | Descripción | Valor por defecto |
|---|---|---|
| `NODE_ENV` | Entorno de ejecución | `development` |
| `PORT` | Puerto de escucha | `4002` |
| `MONGO_URI` | Cadena de conexión a MongoDB (base de datos independiente) | `mongodb://127.0.0.1:27017/supportflow_incidents` |
| `JWT_SECRET` | Debe coincidir con el de `auth-api` | — (obligatorio) |
| `CORS_ORIGIN` | Orígenes permitidos, separados por coma | orígenes de Live Server |
| `RATE_LIMIT_WINDOW_MS` / `RATE_LIMIT_MAX` | Límite general de peticiones | `900000` / `300` |
| `METRICS_BUFFER_SIZE` | Peticiones recientes en memoria para el panel de rendimiento | `200` |
| `REPORT_MAX_ROWS` | Máximo de incidencias incluidas en un reporte PDF | `500` |
| `AUTH_MONGO_URI` | **Solo usada por `npm run seed`**, para vincular las incidencias de ejemplo con los usuarios reales de `auth-api`. No se usa en tiempo de ejecución. | — (opcional) |

---

## Ejecución del proyecto

En dos terminales distintas:

```bash
# Terminal 1
cd auth-api
npm run dev

# Terminal 2
cd incidents-api
npm run dev
```

Deberías ver:

```
[INFO] ... [auth-api] Conexión a MongoDB establecida (supportflow_auth).
[INFO] ... [auth-api] auth-api escuchando en el puerto 4001 (development).
```

```
[INFO] ... [incidents-api] Conexión a MongoDB establecida (supportflow_incidents).
[INFO] ... [incidents-api] incidents-api escuchando en el puerto 4002 (development).
```

Finalmente, abre `index.html` con Live Server (por defecto en `http://127.0.0.1:5500`, ya incluido en `CORS_ORIGIN`).

---

## Ejecución con Docker

Como alternativa a instalar Node.js y MongoDB manualmente, todo el sistema puede levantarse con **Docker Compose**: MongoDB, `auth-api`, `incidents-api` y el frontend (servido con Nginx) quedan orquestados en una sola red de contenedores.

### Requisitos

- [Docker](https://www.docker.com/) y Docker Compose (incluido en Docker Desktop).

### Archivos involucrados

| Archivo | Propósito |
|---|---|
| `auth-api/Dockerfile` | Imagen de `auth-api` (Node 18 alpine). |
| `incidents-api/Dockerfile` | Imagen de `incidents-api` (Node 18 alpine). |
| `Dockerfile` (raíz) | Imagen del frontend estático servido con Nginx. |
| `docker-compose.yml` | Orquesta MongoDB, ambas APIs, el frontend y los servicios opcionales de siembra. |
| `.env.example` (raíz) | Plantilla de variables para `docker-compose.yml` (`JWT_SECRET`, `FRONTEND_PORT`). |

### Pasos

1. Copia el archivo de variables de la raíz y ajusta el secreto:

   ```bash
   cp .env.example .env
   ```

2. Construye e inicia todos los servicios:

   ```bash
   docker compose up --build
   ```

   Esto levanta:

   | Servicio | Puerto publicado | Descripción |
   |---|---|---|
   | `mongo` | `27017` | MongoDB 7, con volumen persistente `supportflow_mongo_data`. |
   | `auth-api` | `4001` | API de autenticación, conectada a `mongodb://mongo:27017/supportflow_auth`. |
   | `incidents-api` | `4002` | API de incidencias, conectada a `mongodb://mongo:27017/supportflow_incidents`. |
   | `frontend` | `8080` (configurable con `FRONTEND_PORT`) | Frontend estático servido con Nginx. |

3. Siembra los datos de demostración (una sola vez, con MongoDB ya corriendo). Estos servicios usan `profiles: ["seed"]`, por lo que **no** se inician con `docker compose up`:

   ```bash
   docker compose --profile seed run --rm auth-seed
   docker compose --profile seed run --rm incidents-seed
   ```

4. Abre `http://localhost:8080` en el navegador. El frontend ya apunta a `http://localhost:4001/api` y `http://localhost:4002/api` (los puertos publicados de cada API), por lo que no requiere configuración adicional.

### Comandos útiles

```bash
# Ver logs en tiempo real de una API
docker compose logs -f auth-api

# Detener todos los servicios
docker compose down

# Detener y además borrar los datos de MongoDB
docker compose down -v
```

> Nota: dentro de la red de Docker, ambas APIs comparten el mismo `JWT_SECRET` inyectado por `docker-compose.yml`, preservando su independencia de código y de base de datos — únicamente cambia *dónde* obtienen ese valor compartido (variables de entorno del contenedor en vez de un archivo `.env` local).

---

## Datos de prueba (seed)

> Esta sección aplica al flujo **sin Docker** (Node.js + MongoDB instalados localmente). Si usas Docker, sigue las instrucciones de la sección anterior.

1. Siembra los usuarios de demostración en `auth-api`:

   ```bash
   cd auth-api
   npm run seed
   ```

2. (Opcional) Para que las incidencias de ejemplo queden vinculadas a los usuarios reales recién creados, define `AUTH_MONGO_URI` en `incidents-api/.env` apuntando a la misma base `supportflow_auth`, y luego siembra las incidencias:

   ```bash
   cd incidents-api
   npm run seed
   ```

Esto crea 15 incidencias de ejemplo con historial y comentarios ya generados, listas para explorar el dashboard y los reportes sin capturar datos manualmente.

---

## Credenciales de demostración

| Rol | Correo | Contraseña |
|---|---|---|
| Administrador | `admin@supportflow.com` | `Admin123.` |
| Soporte | `carlos@supportflow.com` | `Soporte123.` |
| Soporte | `sofia@supportflow.com` | `Soporte123.` |
| Soporte | `diego@supportflow.com` | `Soporte123.` |
| Usuario | `usuario@supportflow.com` | `Usuario123.` |
| Usuario | `maria@correo.com` | `Usuario123.` |
| Usuario (inactivo) | `pedro@correo.com` | `Usuario123.` |

También puedes crear una cuenta nueva desde el enlace **"¿No tienes cuenta? Regístrate"** en la pantalla de inicio de sesión; los registros públicos siempre se crean con rol `usuario`.

---

## Roles y permisos

| Acción | Administrador | Soporte | Usuario |
|---|:---:|:---:|:---:|
| Iniciar sesión / registrarse | ✔ | ✔ | ✔ |
| Ver y editar su propio perfil | ✔ | ✔ | ✔ |
| Crear incidencias | ✔ | ✔ | ✔ |
| Ver **todas** las incidencias | ✔ | ✔ | ✘ (solo las propias) |
| Cambiar estado / prioridad / responsable | ✔ | ✔ | ✘ |
| Editar título/descripción de una incidencia propia **Pendiente** | ✔ | — | ✔ |
| Eliminar incidencias | ✔ | ✘ | ✘ |
| Comentar una incidencia visible | ✔ | ✔ | ✔ (solo las propias) |
| Ver listado de usuarios | ✔ | ✔ (solo lectura, para asignar) | ✘ |
| Crear / editar / eliminar usuarios | ✔ | ✘ | ✘ |
| Ver dashboard y métricas de negocio | ✔ | ✔ | ✘ |
| Ver rendimiento técnico de las APIs | ✔ | ✘ | ✘ |
| Generar reportes PDF | ✔ | ✔ | ✘ |

La autorización se aplica en **dos niveles**: middleware `authenticate` (verifica el JWT) y middleware `authorize(...roles)` (verifica el rol permitido) en cada ruta protegida, además de reglas de negocio adicionales dentro de los `services` (por ejemplo, un `usuario` solo puede ver y comentar sus propias incidencias).

---

## API de autenticación (`auth-api`)

URL base: `http://localhost:4001/api`

### `POST /auth/registro`

Crea una cuenta nueva con rol `usuario`.

```json
// Petición
{
  "nombre": "Laura Gómez",
  "email": "laura@correo.com",
  "password": "Laura2026."
}
```

```json
// Respuesta 201
{
  "success": true,
  "message": "Cuenta creada correctamente.",
  "data": {
    "user": { "id": "66f...", "nombre": "Laura Gómez", "email": "laura@correo.com", "rol": "usuario", "estado": "activo" },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

### `POST /auth/login`

```json
// Petición
{ "email": "admin@supportflow.com", "password": "Admin123." }
```

```json
// Respuesta 200
{
  "success": true,
  "message": "Inicio de sesión exitoso.",
  "data": { "user": { "id": "66f...", "nombre": "Administrador General", "rol": "admin" }, "token": "eyJ..." }
}
```

### `GET /usuarios/perfil` · `PUT /usuarios/perfil`

Requieren `Authorization: Bearer <token>`. Devuelven/actualizan los datos del usuario autenticado.

### `GET /usuarios` (admin, soporte)

Lista paginada. Parámetros de consulta: `page`, `limit`, `search`, `rol`, `estado`.

### `GET /usuarios/:id` (admin, soporte) · `PUT /usuarios/:id` (admin) · `DELETE /usuarios/:id` (admin)

Consulta, edición y eliminación de una cuenta. `PUT` admite `nombre`, `email`, `rol`, `estado`, `departamento`.

### `GET /metricas/rendimiento` (admin)

Devuelve estadísticas reales de tráfico de `auth-api`: total de solicitudes, latencia promedio, tasa de error, disponibilidad, solicitudes por endpoint y bitácora reciente.

### `GET /health`

Endpoint público de comprobación de estado del servicio.

---

## API de incidencias (`incidents-api`)

URL base: `http://localhost:4002/api`

Todas las rutas de `/incidencias`, `/metricas` y `/reportes` requieren `Authorization: Bearer <token>` emitido por `auth-api`.

### `POST /incidencias`

```json
// Petición
{
  "titulo": "El sistema no carga el módulo de reportes",
  "descripcion": "Al intentar abrir el módulo de reportes, la pantalla se queda en blanco.",
  "categoria": "Software",
  "prioridad": "Alta"
}
```

```json
// Respuesta 201
{
  "success": true,
  "message": "Incidencia registrada correctamente.",
  "data": {
    "id": "66f...",
    "folio": "INC-2026-016",
    "titulo": "El sistema no carga el módulo de reportes",
    "estado": "Pendiente",
    "creadoPor": { "id": "66f...", "nombre": "Ana López", "email": "usuario@supportflow.com" },
    "asignadoA": null,
    "comentarios": [],
    "historial": [{ "accion": "Creación", "descripcion": "La incidencia INC-2026-016 fue registrada.", "usuario": { "...": "..." }, "fecha": "2026-07-22T10:00:00.000Z" }],
    "createdAt": "2026-07-22T10:00:00.000Z",
    "updatedAt": "2026-07-22T10:00:00.000Z"
  }
}
```

### `GET /incidencias`

Búsqueda, filtrado, ordenamiento y paginación. Parámetros de consulta:

| Parámetro | Descripción |
|---|---|
| `page`, `limit` | Paginación |
| `search` | Búsqueda por folio, título o descripción |
| `estado`, `prioridad`, `categoria` | Filtros exactos |
| `asignadoA` | Filtra por id del usuario asignado |
| `sortBy` | `createdAt`, `updatedAt`, `titulo`, `prioridad`, `estado`, `folio` |
| `sortOrder` | `asc` o `desc` |

Un usuario con rol `usuario` únicamente recibe **sus propias** incidencias; `soporte` y `admin` reciben todas.

### `GET /incidencias/:id` · `PUT /incidencias/:id` · `DELETE /incidencias/:id` (admin)

`PUT` acepta `titulo`, `descripcion`, `categoria`, `prioridad`, `estado`, `asignadoA` (objeto `{id,nombre,email}` o `null`), según el rol del solicitante. Cada cambio de `estado`, `prioridad` o `asignadoA` genera automáticamente una entrada en `historial`.

### `POST /incidencias/:id/comentarios`

```json
{ "texto": "Ya se revisó el servidor, se está aplicando la corrección." }
```

### `GET /metricas/resumen` (admin, soporte)

Totales generales e indicadores por estado, prioridad, categoría, usuario asignado, usuario creador, mes y tiempo de resolución promedio por categoría — calculados con el *aggregation framework* de MongoDB.

### `GET /metricas/rendimiento` (admin)

Estadísticas reales de tráfico de `incidents-api`, en el mismo formato que su equivalente en `auth-api`.

### `GET /reportes/incidencias/pdf` (admin, soporte)

Genera y descarga un PDF corporativo con logo, título, fecha de generación, tarjetas de resumen, distribución por estado y tabla completa de incidencias, con pie de página numerado. Acepta los filtros `from`, `to`, `estado`, `prioridad`, `categoria` como *query params*.

### `GET /health`

Endpoint público de comprobación de estado del servicio.

---

## Seguridad implementada

- **Hash de contraseñas** con `bcryptjs` (nunca se almacena ni se devuelve la contraseña en texto plano).
- **JWT** firmado con secreto compartido, verificado de forma independiente en cada API, con expiración configurable.
- **Middleware de autenticación** (`authenticate`) y **de autorización** (`authorize(...roles)`) en todas las rutas protegidas.
- **Validación de entradas** exhaustiva con `express-validator` en ambas APIs (longitudes, formatos, enums, tipos).
- **Cabeceras de seguridad** con `helmet`.
- **CORS** restringido a una lista blanca de orígenes configurable por variable de entorno.
- **Rate limiting** general y un límite más estricto específico para `/auth/login` (mitiga ataques de fuerza bruta).
- **Sanitización contra inyección NoSQL** con `express-mongo-sanitize`.
- **Manejo centralizado de errores**, sin exponer detalles internos en producción (`NODE_ENV=production`).
- **Variables de entorno** para todo dato sensible o dependiente del entorno (nunca *hardcodeado*).
- **Escape de HTML** en el frontend antes de insertar contenido generado por el usuario en el DOM, para mitigar XSS.

---

## Dashboard y reportes

El dashboard (`GET /metricas/resumen` + `GET /metricas/rendimiento`) alimenta con **datos reales** las siguientes visualizaciones con Chart.js:

- Tendencia mensual de incidencias registradas vs. resueltas
- Distribución por estado, por prioridad y por categoría
- Tiempo de resolución promedio por categoría
- Incidencias por usuario asignado (carga del equipo de soporte) e incidencias por usuario creador
- Tráfico comparado y códigos HTTP de ambas APIs
- Latencia, disponibilidad, endpoints más solicitados y tasa de error de cada API (página "Rendimiento de APIs")
- Tarjetas de indicadores: total, pendientes, en proceso, resueltas, críticas y resolución promedio

El reporte PDF se genera **en el servidor** (`incidents-api`, con `pdfkit`) e incluye logotipo, título, fecha de generación, tarjetas de resumen, gráfica de distribución por estado, tabla completa de incidencias y pie de página con numeración.

---

## Capturas sugeridas

Para la entrega de la práctica se recomienda incluir capturas de:

1. Pantalla de inicio de sesión y de registro.
2. Dashboard completo (con datos ya sembrados).
3. Listado de incidencias con filtros y paginación en uso.
4. Modal de edición de una incidencia mostrando comentarios e historial.
5. Página de administración de usuarios (crear/editar/eliminar).
6. Página de rendimiento de APIs.
7. Reporte PDF generado, abierto en el visor de PDF.
8. Una petición exitosa y una fallida vistas desde Postman/Insomnia, para evidenciar los códigos de estado HTTP.

---

## Conclusiones

SupportFlow demuestra, en un caso de uso realista, cómo dos servicios REST completamente independientes pueden colaborar mediante un contrato simple (un JWT firmado con un secreto compartido) sin acoplar su código ni su base de datos. La separación por capas (`routes`/`controllers`/`services`/`repositories`) facilita las pruebas, el mantenimiento y la incorporación de nuevas reglas de negocio, mientras que el uso de DTOs evita filtrar información sensible hacia el cliente. La combinación de `helmet`, `cors`, `express-rate-limit`, `express-mongo-sanitize`, `bcryptjs` y validación exhaustiva de entradas cubre los vectores de ataque más comunes en una API REST (fuerza bruta, inyección NoSQL, XSS, exposición de credenciales). Finalmente, alimentar el dashboard y los reportes con datos genuinos —obtenidos mediante el *aggregation framework* de MongoDB y un monitor de rendimiento propio— en lugar de datos simulados, resulta en una aplicación que refleja fielmente el estado real del sistema en todo momento.
