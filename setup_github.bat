@echo off
echo Setting up DOT repository on GitHub...
echo.

REM Initialize git if not already done
if not exist .git (
    echo Initializing git repository...
    git init
    echo.
)

REM Add all files
echo Adding all files to git...
git add .
echo.

REM Initial commit
echo Creating initial commit...
git commit -m "Initial commit: DOT voice assistant MVP

- Complete Flutter app structure
- Cloudflare Worker backend (already deployed)
- Voice capture with speech-to-text
- Press-to-talk floating widget
- Firebase integration
- Full documentation and architecture

Backend Status: 100% Complete (Kori Willis)
Frontend Status: In Progress (Bridget Thomas)
Production URL: https://dot-voice-worker.ryan-glomboske.workers.dev"
echo.

REM Add GitHub remote
echo Adding GitHub remote...
git remote add origin https://github.com/ryansomething27/DOT.git
echo.

REM Create main branch and push
echo Pushing to GitHub...
git branch -M main
git push -u origin main
echo.

echo ========================================
echo GitHub setup complete!
echo Repository: https://github.com/ryansomething27/DOT
echo ========================================
pause