@echo off
echo [DOT] Cleaning up problematic files...

echo Removing backup files that cause compilation errors...

echo # DELETED > temp_voice_service_backup.dart
echo # DELETED > temp_voice_service_backup.txt

echo.
echo Running flutter clean to clear analysis cache...
flutter clean

echo.
echo Getting fresh dependencies...
flutter pub get

echo.
echo Testing compilation...
flutter analyze

echo.
echo ✅ Project cleaned! Try running the app now.
pause
