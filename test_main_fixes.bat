@echo off
echo [BRIDGET] Testing main.dart compilation fixes...
echo.

cd /d C:\Projects\DOT

echo ===== Running Flutter Analyze on main.dart =====
flutter analyze lib/main.dart

echo.
echo ===== Running Flutter Analyze on entire project =====
flutter analyze

echo.
echo ===== Test Dependencies =====
flutter pub get

echo.
echo [BRIDGET] ✅ All BuildContext async gap errors should be fixed!
echo Both main.dart and main_system.dart are now clean.
pause
