@echo off
:: Builds the installer + portable exe into the "dist" folder.
cd /d "%~dp0"
where npm >nul 2>nul
if errorlevel 1 (
  echo.
  echo npm was not found in this window.
  echo.
  echo If you installed Node with fnm, open PowerShell instead and run these lines, one at a time:
  echo     fnm env --use-on-cd ^| Out-String ^| Invoke-Expression
  echo     fnm use 26.13.1
  echo     cd "%~dp0"
  echo     npm install
  echo     npm run dist
  echo.
  echo Otherwise install Node.js LTS from nodejs.org, close this window, and run this file again.
  pause
  exit /b 1
)
call npm install
if errorlevel 1 goto fail
call npm run dist
if errorlevel 1 goto fail
echo.
echo Done. The installer and the portable exe are in the "dist" folder.
pause
exit /b 0
:fail
echo.
echo BUILD FAILED - read the messages above.
pause
exit /b 1
