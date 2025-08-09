@echo off
REM DOT Backend Deployment Script - Enhanced Version
REM [Kori Willis] - August 3, 2025

echo ================================
echo DOT Backend Deployment
echo ================================
echo.

REM Check if we're in the right directory
if not exist "cloudflare\worker.js" (
    echo ERROR: Please run this script from the DOT project root
    echo Expected path: C:\Projects\DOT
    pause
    exit /b 1
)

echo Step 1: Installing dependencies...
echo ---------------------------------
cd cloudflare
call npm install
if %errorlevel% neq 0 (
    echo ERROR: Failed to install dependencies
    pause
    exit /b 1
)

echo.
echo Step 2: Installing Wrangler globally...
echo ---------------------------------------
call npm install -g wrangler@latest
if %errorlevel% neq 0 (
    echo Warning: Could not install wrangler globally
    echo Trying local installation...
    call npm install wrangler@latest
)

echo.
echo Step 3: Checking Cloudflare authentication...
echo ---------------------------------------------
REM Try global wrangler first, then local
where wrangler >nul 2>&1
if %errorlevel% equ 0 (
    call wrangler whoami
) else (
    call npx wrangler whoami
)

if %errorlevel% neq 0 (
    echo.
    echo Please login to Cloudflare:
    where wrangler >nul 2>&1
    if %errorlevel% equ 0 (
        call wrangler login
    ) else (
        call npx wrangler login
    )
)

echo.
echo Step 4: Validating configuration...
echo -----------------------------------
echo Account ID: 214f246a805967f81a18fa1861815535
echo KV Namespaces:
echo   - CONVERSATIONS: 8be7a132c7a7403884841be8fe54df66
echo   - VOICE_CACHE: 2334c33d4676484d89fcf038f1956813
echo   - PREFERENCES: 2d3903e1c9444b6891dab279f4998cab
echo.

echo Step 5: Deploying to Cloudflare Workers...
echo ------------------------------------------
REM Use npx to run local wrangler
call npx wrangler deploy
if %errorlevel% neq 0 (
    echo ERROR: Deployment failed
    echo.
    echo Troubleshooting tips:
    echo 1. Make sure you're logged into Cloudflare: npx wrangler login
    echo 2. Check wrangler.toml has correct account_id
    echo 3. Verify KV namespace IDs are correct
    echo 4. Try running: npx wrangler deploy --compatibility-date 2024-08-01
    pause
    exit /b 1
)

echo.
echo ================================
echo DEPLOYMENT SUCCESSFUL!
echo ================================
echo.
echo Your DOT backend is now live at:
echo https://dot-voice-worker.ryan-glomboske.workers.dev
echo.
echo API Endpoints:
echo   POST /voice/transcribe - Voice to text
echo   POST /chat - AI chat
echo   POST /commands/process - Process commands
echo   GET /user/items - Get user data
echo   GET /health - Check service status
echo.
echo Test your deployment:
echo   curl https://dot-voice-worker.ryan-glomboske.workers.dev/health
echo.
echo Next Steps:
echo 1. Create Firebase project "dot-app-homehustle"
echo 2. Enable Firestore and anonymous auth
echo 3. Deploy Firebase rules: firebase deploy --only firestore:rules
echo 4. Test the endpoints with the test suite: node test_endpoints.js
echo.
echo [Kori Willis] - Backend deployment complete
echo.
pause
