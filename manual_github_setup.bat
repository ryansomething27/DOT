@echo off
echo ========================================
echo Alternative: Manual GitHub Setup
echo ========================================
echo.

cd C:\Projects\DOT

REM Initialize git if not already done
if not exist .git (
    echo Initializing git repository...
    git init
    echo.
)

REM Configure git user
git config user.name "Ryan Glomboske"
git config user.email "ryan.glomboske@gmail.com"

REM Add all files
echo Adding all files to git...
git add .
echo.

REM Create comprehensive initial commit
echo Creating initial commit...
git commit -m "Initial commit: DOT Voice Assistant MVP - Production Ready" -m "Complete Flutter application with Cloudflare Worker backend" -m "Backend Status: 100% Complete (deployed to production)" -m "Frontend Status: Functional with live API integration" -m "Production URL: https://dot-voice-worker.ryan-glomboske.workers.dev"
echo.

echo ========================================
echo Local repository ready!
echo ========================================
echo.
echo Now do the following:
echo.
echo 1. Go to https://github.com/new
echo 2. Repository name: DOT
echo 3. Description: Digital Organizing Tool - Voice-activated personal assistant
echo 4. Set to Public
echo 5. DON'T initialize with README (we have one)
echo 6. Click "Create repository"
echo.
echo 7. Then run these commands:
echo    git remote add origin https://github.com/ryansomething27/DOT.git
echo    git branch -M main
echo    git push -u origin main
echo.
pause