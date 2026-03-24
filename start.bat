@echo off
echo ========================================
echo   NT Gaming Hub - Starting Application
echo ========================================
echo.

:: Seed the database
echo [1/3] Seeding database...
cd /d "%~dp0backend"
call npm run seed
echo.

:: Start backend in background
echo [2/3] Starting Backend (port 5000)...
start "NTGamingHub-Backend" cmd /k "cd /d %~dp0backend && node server.js"

:: Wait a moment for backend to start
timeout /t 3 /nobreak >nul

:: Start frontend
echo [3/3] Starting Frontend (port 5173)...
echo.
echo ========================================
echo   App running at: http://localhost:5173
echo ========================================
echo.
echo   Demo Accounts:
echo   User:  amit@user.com / user123
echo   Owner: nisha@gmail.com / owner@123
echo   Admin: tarun@gmail.com / admin
echo.
echo   Close this window to stop the frontend.
echo   Close the "NTGamingHub-Backend" window to stop the API.
echo ========================================
echo.
cd /d "%~dp0frontend"
call npm run dev
