@echo off
echo ========================================
echo Creating DOT repository on GitHub...
echo ========================================
echo.

cd C:\Projects\DOT

REM Initialize git if not already done
if not exist .git (
    echo Initializing git repository...
    git init
    echo.
)

REM Configure git user if needed
git config user.name "Ryan Glomboske"
git config user.email "ryan.glomboske@gmail.com"

REM Add all files
echo Adding all files to git...
git add .
echo.

REM Create comprehensive initial commit
echo Creating initial commit...
git commit -m "Initial commit: DOT Voice Assistant MVP

Complete Flutter application with production backend integration

Features implemented:
- Voice capture with speech-to-text (Flutter)
- Press-to-talk floating widget with animations
- Real-time backend connectivity status
- Full Cloudflare Worker API (100% complete by Kori Willis)
- Firebase Firestore integration
- Session management and conversation history
- Intent detection for commands (notes, todos, shopping lists)
- Production deployment at https://dot-voice-worker.ryan-glomboske.workers.dev

Tech Stack:
- Frontend: Flutter 3.0+ with Riverpod state management
- Backend: Cloudflare Workers with KV storage
- AI: OpenAI Whisper + Llama 2
- Database: Firebase Firestore
- Auth: Firebase Anonymous Authentication

Status:
- Backend: 100% Complete and Deployed (Kori Willis)
- Frontend: Functional, needs final polish (Bridget Thomas)
- Integration: Ready for testing (Fred Smart)

Team: BlackSite Labs
- Fred Smart: Lead Developer
- Kori Willis: Backend Development
- Bridget Thomas: Frontend Development
- Ryan Glomboske: Founder & Product Vision"
echo.

REM Create the repository on GitHub using GitHub CLI
echo Creating repository on GitHub...
gh repo create ryansomething27/DOT --public --source=. --remote=origin --description "DOT - Digital Organizing Tool. Voice-activated personal assistant for Home Hustle." --push
echo.

echo ========================================
echo GitHub repository created successfully!
echo ========================================
echo.
echo Repository URL: https://github.com/ryansomething27/DOT
echo.
echo Next steps:
echo 1. Visit https://github.com/ryansomething27/DOT
echo 2. Add topics: flutter, firebase, cloudflare-workers, voice-assistant
echo 3. Enable GitHub Pages if you want documentation site
echo.
pause