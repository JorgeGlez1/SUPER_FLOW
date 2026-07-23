@echo off
setlocal

echo ============================================
echo   SupportFlow - Iniciando el proyecto
echo ============================================
echo.

echo [1/3] Asegurando que MongoDB este corriendo...
net start MongoDB >nul 2>&1
echo       MongoDB listo.
echo.

echo [2/3] Iniciando auth-api en una nueva ventana (puerto 4001)...
start "SupportFlow - auth-api (4001)" "%~dp0auth-api\dev.bat"

echo [3/3] Iniciando incidents-api en una nueva ventana (puerto 4002)...
start "SupportFlow - incidents-api (4002)" "%~dp0incidents-api\dev.bat"

echo.
echo Esperando a que ambas APIs terminen de arrancar...
ping -n 8 127.0.0.1 >nul

echo Abriendo el frontend en tu navegador...
start "" "%~dp0index.html"

echo.
echo ============================================
echo   Listo. Deja abiertas las dos ventanas negras
echo   (auth-api e incidents-api) mientras uses el
echo   sistema. Para apagar todo, solo cierralas.
echo ============================================
echo.
pause
