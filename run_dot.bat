@echo off
echo [DOT] Running app with simulated voice...
echo.

echo Step 1: Installing Flutter dependencies...
flutter pub get

echo.
echo Step 2: Launching DOT app...
echo.
echo Instructions:
echo - Tap the blue DOT button to "listen" (simulated)
echo - Try different voice commands (simulated)
echo - Hold DOT button to show/hide floating widgets
echo.
echo Commands to test:
echo - "Show me my todos" = shows widgets
echo - "Buy some groceries" = creates ToGet item
echo - "Call mom" = creates Todo item
echo - "Remember John likes coffee" = creates Note item
echo.

flutter run -d windows

echo.
echo App closed. Press any key to exit...
pause >nul
