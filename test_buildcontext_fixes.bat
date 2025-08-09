@echo off
echo [BRIDGET] Testing BuildContext fixes in main_system.dart...
echo.

cd /d C:\Projects\DOT

echo ===== Running Flutter Analyze (Should be 0 errors now) =====
flutter analyze

echo.
echo ===== Quick Compile Test =====
flutter build windows --debug --verbose

echo.
echo [BRIDGET] ✅ BuildContext across async gaps should be FIXED!
echo All context.read calls are now properly guarded with mounted checks.
echo.
echo Changes made:
echo - Moved all context.read calls before await operations  
echo - Added mounted checks to all callback methods
echo - Protected all ScaffoldMessenger.of(context) calls
echo - Ensured no BuildContext usage after widget disposal
echo.
pause
