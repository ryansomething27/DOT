# DOT - Digital Organizing Tool

[![Flutter](https://img.shields.io/badge/Flutter-3.0+-blue)](https://flutter.dev)
[![Firebase](https://img.shields.io/badge/Firebase-Ready-orange)](https://firebase.google.com)
[![Cloudflare](https://img.shields.io/badge/Cloudflare-Workers-orange)](https://workers.cloudflare.com)
[![Status](https://img.shields.io/badge/Backend-100%25%20Complete-green)](https://dot-voice-worker.ryan-glomboske.workers.dev)

## 🎯 Overview

DOT is a voice-activated personal assistant that captures and organizes your thoughts, tasks, and shopping lists through natural conversation. Simply press the floating button and speak - DOT handles the rest.

## 🚀 Production Status

- **Backend**: ✅ 100% Complete and Deployed
- **API URL**: `https://dot-voice-worker.ryan-glomboske.workers.dev`
- **Frontend**: 🚧 In Progress
- **Target Launch**: August 9, 2025

## 🛠 Tech Stack

- **Frontend**: Flutter 3.0+ with Material Design
- **Backend**: Cloudflare Workers with KV Storage
- **AI**: OpenAI Whisper (transcription) + Llama 2 (processing)
- **Database**: Firebase Firestore
- **Auth**: Firebase Anonymous Authentication

## 📁 Project Structure

```
DOT/
├── lib/                    # Flutter application code
│   ├── main.dart          # App entry point
│   ├── screens/           # UI screens
│   ├── widgets/           # Custom widgets
│   ├── services/          # Voice, API, Firebase services
│   └── models/            # Data models
├── cloudflare/            # Backend Worker code
│   ├── worker.js          # Main API endpoints
│   ├── firebase-service.js # Firebase integration
│   └── wrangler.toml      # Deployment config
└── docs/                  # Documentation
```

## 🎨 Features

### Completed ✅
- Voice capture with speech-to-text
- Floating press-to-talk button
- Smart edge-snapping drag behavior
- Haptic feedback
- 2-second pause detection
- Complete backend API
- Firebase integration
- Session management

### In Development 🚧
- ML Kit categorization
- Transparent overlay UI
- Real-time sync
- Multi-device support

## 🔧 Quick Start

### Prerequisites
- Flutter 3.0+
- Node.js 16+
- Firebase project
- Cloudflare account

### Setup

```bash
# Clone the repository
git clone https://github.com/ryansomething27/DOT.git
cd DOT

# Install Flutter dependencies
flutter pub get

# Install Node dependencies for backend
cd cloudflare
npm install
cd ..

# Run the app
flutter run
```

### Backend Deployment (Already Complete)

The backend is fully deployed at `https://dot-voice-worker.ryan-glomboske.workers.dev`

To redeploy:
```bash
cd cloudflare
wrangler publish
```

## 📡 API Endpoints

All endpoints are live and ready for integration:

- `POST /voice/transcribe` - Convert audio to text
- `POST /chat` - Process natural language commands
- `POST /commands/process` - Execute specific commands
- `GET /user/items` - Retrieve notes, todos, and shopping lists
- `POST /user/link` - Link to Home Hustle account
- `GET /health` - Service health check

## 👥 Team

- **Fred Smart** - Lead Developer & Integration
- **Kori Willis** - Backend Development (Complete)
- **Bridget Thomas** - Frontend Development
- **Ryan Glomboske** - Founder & Product Vision

## 📄 License

© 2025 Home Hustle Inc. All rights reserved.

---

**Built with ❤️ by the BlackSite Labs team**