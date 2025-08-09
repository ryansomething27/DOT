@echo off
echo [DOT] Testing compilation...
echo.

echo Step 1: Cleaning previous build...
flutter clean

echo.
echo Step 2: Getting fresh dependencies...
flutter pub get

echo.
echo Step 3: Analyzing code for errors...
flutter analyze

echo.
echo Step 4: Testing build (dry run)...
flutter build windows --dry-run

echo.
if %ERRORLEVEL% == 0 (
    echo ✅ SUCCESS: All compilation errors fixed!
    echo.
    echo Ready to run: flutter run -d windows
) else (
    echo ❌ Still have compilation errors - check output above
)

echo.
pause
