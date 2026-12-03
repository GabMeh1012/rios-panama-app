@echo off
rem Apaga la API y la app que abrio iniciar.bat.
setlocal

echo Cerrando ventanas de la API y la app...
taskkill /FI "WINDOWTITLE eq Rios PTY - API*" /T /F >nul 2>&1
taskkill /FI "WINDOWTITLE eq Rios PTY - App*" /T /F >nul 2>&1

rem Por si quedo algun proceso escuchando en los puertos (por ejemplo, si se inicio a mano).
for %%P in (8082 5173) do (
  for /f "tokens=5" %%I in ('netstat -ano ^| findstr /R /C:":%%P .*LISTENING"') do (
    taskkill /PID %%I /T /F >nul 2>&1
  )
)

echo Listo: API (8082) y app (5173) apagadas.
endlocal
