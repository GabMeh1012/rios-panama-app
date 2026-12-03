@echo off
rem Inicia la API (puerto 8082) y la app (puerto 5173), cada una en su propia ventana.
rem Los secretos se leen de api\.env (copiar api\.env.example y llenarlo; git lo ignora).
setlocal
cd /d "%~dp0"

rem 1. Cargar secretos de api\.env, si existe (si no, se usan las variables de entorno de Windows).
if exist "api\.env" (
  for /f "usebackq eol=# tokens=1,* delims==" %%a in ("api\.env") do set "%%a=%%b"
)
if not defined SERVER_PORT set "SERVER_PORT=8082"

set "FALTAN="
if not defined DB_PASSWORD set "FALTAN=%FALTAN% DB_PASSWORD"
if not defined JWT_SECRET set "FALTAN=%FALTAN% JWT_SECRET"
if not defined SUPABASE_SECRET_KEY set "FALTAN=%FALTAN% SUPABASE_SECRET_KEY"
if defined FALTAN (
  echo Faltan estas variables:%FALTAN%
  echo Copia api\.env.example como api\.env y llena los valores.
  pause
  exit /b 1
)

rem 2. Preparar la app la primera vez.
if not exist "app\.env" copy "app\.env.example" "app\.env" >nul
if not exist "app\node_modules" if not exist "node_modules" (
  echo Instalando dependencias de la app...
  pushd app
  call npm install
  popd
)

rem 3. Arrancar cada una en su ventana (apagar.bat las cierra por el titulo).
start "Rios PTY - API" /d "%~dp0api" cmd /k mvnw.cmd spring-boot:run
start "Rios PTY - App" /d "%~dp0app" cmd /k npm run dev -- --port 5173 --strictPort

echo.
echo La API tarda unos segundos en arrancar (lista cuando diga "Started").
echo App ciudadana:  http://localhost:5173
echo Panel admin:    http://localhost:5173/admin.html
echo Para apagar todo: apagar.bat
endlocal
