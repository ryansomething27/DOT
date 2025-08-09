@echo off
REM DOT App Setup Script for Windows
REM [Fred Smart] - August 3, 2025

echo.
echo 🚀 Setting up DOT Voice Assistant...
echo.

REM Check if Flutter is installed
where flutter >nul 2>nul
if %errorlevel% neq 0 (
    echo ❌ Flutter is not installed. Please install Flutter first.
    echo Visit: https://flutter.dev/docs/get-started/install
    exit /b 1
)

REM Check if Node.js is installed
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo ❌ Node.js is not installed. Please install Node.js first.
    echo Visit: https://nodejs.org/
    exit /b 1
)

echo ✅ Prerequisites checked
echo.

REM Create Flutter project structure
echo 📦 Initializing Flutter project...
call flutter create . --org com.homehustle --project-name dot --platforms ios,android,web

REM Get Flutter dependencies
echo 📥 Installing Flutter dependencies...
call flutter pub get

REM Install Node dependencies for Cloudflare
echo 📥 Installing Cloudflare dependencies...
call npm install

echo.
echo ✅ Setup complete!
echo.
echo Next steps:
echo 1. Configure Firebase: flutterfire configure
echo 2. Update wrangler.toml with your Cloudflare account ID
echo 3. Run locally: flutter run
echo 4. Deploy worker: npm run deploy
echo.
echo Happy coding! 🎉
echo [Fred Smart]

pause
