@echo off
REM Quick DOT Setup - Run After Flutter is Installed
REM [Fred Smart] - August 3, 2025

echo.
echo Running Flutter setup for DOT...
echo.

REM Get Flutter dependencies
echo Installing dependencies...
call flutter pub get

echo.
echo Setup complete! You can now:
echo 1. Run the app: flutter run
echo 2. Run tests: flutter test
echo 3. Build APK: flutter build apk
echo.
echo [Fred Smart]
