@echo off
rem Copyright (c) 2026 quallucan - MIT
setlocal
set "app=%~dp0dist\demo-win-x64\ReadingLite\ReadingLite.exe"
if not exist "%app%" (
  echo No local Reading Lite build. See reading-lite\README.md to build the demo-win-x64 package.
  exit /b 1
)
start "" "%app%"
