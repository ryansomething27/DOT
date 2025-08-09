@echo off
echo [DOT Setup] Installing Flutter dependencies with voice recognition...

echo.
echo Installing packages...
flutter pub get

echo.
echo Checking for Flutter doctor issues...
flutter doctor

echo.
echo [DOT Setup] ✅ Setup complete!
echo.
echo To test voice recognition:
echo 1. Run: flutter run -d windows (or chrome for web testing)
echo 2. Tap the DOT button and speak
echo 3. Say "Show me my todos" to test display commands
echo 4. Say "Buy some milk" to test item creation
echo.
echo Note: Microphone permissions will be requested on first use.
echo.
pause
