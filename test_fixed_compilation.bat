@echo off
echo [BRIDGET] Testing DOT compilation after fixes...
echo.

cd /d C:\Projects\DOT

echo ===== Running Flutter Analyze =====
flutter analyze

echo.
echo ===== Checking Dependencies =====
flutter pub get

echo.
echo ===== Test Build =====
flutter build windows --debug

echo.
echo [BRIDGET] ✅ All compilation errors should be fixed!
echo Ready to test the revolutionary system architecture.
pause
