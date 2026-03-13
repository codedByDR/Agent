@echo off
echo =====================================================
echo  Nila - Frontend Startup
echo =====================================================

SET LOCAL_DIR=C:\Users\%USERNAME%\AppData\Local\Temp\nila-frontend-modules
SET FRONTEND_DIR=%~dp0frontend
SET PNPM=%APPDATA%\npm\pnpm.cmd

echo [INFO] Frontend source: %FRONTEND_DIR%
echo [INFO] Node modules: %LOCAL_DIR%

if not exist "%LOCAL_DIR%\node_modules\vite\package.json" (
  echo [INFO] Installing node_modules on local drive (network drive workaround)...
  if not exist "%LOCAL_DIR%" mkdir "%LOCAL_DIR%"
  copy /y "%FRONTEND_DIR%\package.json" "%LOCAL_DIR%\package.json"
  if exist "%FRONTEND_DIR%\pnpm-lock.yaml" copy /y "%FRONTEND_DIR%\pnpm-lock.yaml" "%LOCAL_DIR%\pnpm-lock.yaml"
  cd /d "%LOCAL_DIR%"
  if exist "%PNPM%" (
    "%PNPM%" install --no-frozen-lockfile
  ) else (
    "C:\Program Files\nodejs\npm.cmd" install
  )
)

cd /d "%LOCAL_DIR%"
echo [INFO] Copying source files...
xcopy /e /y /i "%FRONTEND_DIR%\src" ".\src\" >nul
copy /y "%FRONTEND_DIR%\index.html" ".\index.html" >nul
copy /y "%FRONTEND_DIR%\vite.config.js" ".\vite.config.js" >nul
copy /y "%FRONTEND_DIR%\tailwind.config.js" ".\tailwind.config.js" >nul
copy /y "%FRONTEND_DIR%\postcss.config.js" ".\postcss.config.js" >nul

echo.
echo [INFO] Starting Vite dev server on http://localhost:5173
echo [INFO] (Running from local drive for network compatibility)
echo.
node ".\node_modules\vite\bin\vite.js" --host 0.0.0.0
