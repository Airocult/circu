@echo off

REM Circuit Builder Application - Windows Start Script
REM This script installs dependencies and starts the circuit builder application

echo Starting Circuit Builder Application...
echo =====================================

REM Check if Node.js is installed
where node >nul 2>nul
if %ERRORLEVEL% neq 0 (
    echo Error: Node.js is not installed. Please install Node.js 18+ first.
    echo Visit: https://nodejs.org/
    exit /b 1
)

REM Check Node.js version
for /f "tokens=1,2,3 delims=v." %%a in ('node -v') do set NODE_VERSION=%%b
if %NODE_VERSION% LSS 18 (
    echo Error: Node.js version 18 or higher is required. Current version: %NODE_VERSION%
    exit /b 1
)

REM Install dependencies if node_modules doesn't exist
if not exist "node_modules" (
    echo Installing dependencies...
    call npm install
    if %ERRORLEVEL% neq 0 (
        echo Error: Failed to install dependencies
        exit /b 1
    )
)

REM Start the application
echo Starting development server...
echo The application will be available at http://localhost:5000
echo Press Ctrl+C to stop the server
echo.

REM Set environment variables and run the app
set NODE_ENV=development
call npx cross-env NODE_ENV=development tsx server/index.ts