@echo off
echo [DOT] Final cleanup and test...
echo.

echo Step 1: Flutter clean to clear all caches...
flutter clean

echo.
echo Step 2: Fresh dependency install...
flutter pub get

echo.
echo Step 3: Clear VS Code analysis cache...
echo Close VS Code and reopen the project after this completes.

echo.
echo Step 4: Check for remaining errors...
flutter analyze --no-fatal-infos

echo.
echo ✅ PROJECT SHOULD BE CLEAN NOW!
echo.
echo Next steps:
echo 1. Close VS Code completely
echo 2. Reopen VS Code 
echo 3. Open the DOT project
echo 4. Run: flutter run -d windows
echo.
pause
