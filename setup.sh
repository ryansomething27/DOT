#!/bin/bash
# DOT App Setup Script
# [Fred Smart] - August 3, 2025

echo "🚀 Setting up DOT Voice Assistant..."

# Check if Flutter is installed
if ! command -v flutter &> /dev/null; then
    echo "❌ Flutter is not installed. Please install Flutter first."
    echo "Visit: https://flutter.dev/docs/get-started/install"
    exit 1
fi

# Check if Node.js is installed (for Cloudflare Workers)
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js first."
    echo "Visit: https://nodejs.org/"
    exit 1
fi

echo "✅ Prerequisites checked"

# Create Flutter project structure
echo "📦 Initializing Flutter project..."
flutter create . --org com.homehustle --project-name dot --platforms ios,android,web

# Get Flutter dependencies
echo "📥 Installing Flutter dependencies..."
flutter pub get

# Install Node dependencies for Cloudflare
echo "📥 Installing Cloudflare dependencies..."
npm install

# Create Firebase configuration placeholder
echo "🔥 Creating Firebase config placeholder..."
cat > lib/firebase_options.dart << 'EOF'
// Firebase configuration
// TODO: Replace with actual Firebase config from FlutterFire CLI
// Run: flutterfire configure

class DefaultFirebaseOptions {
  static const FirebaseOptions currentPlatform = FirebaseOptions(
    apiKey: 'YOUR_API_KEY',
    appId: 'YOUR_APP_ID',
    messagingSenderId: 'YOUR_SENDER_ID',
    projectId: 'YOUR_PROJECT_ID',
  );
}

class FirebaseOptions {
  final String apiKey;
  final String appId;
  final String messagingSenderId;
  final String projectId;
  
  const FirebaseOptions({
    required this.apiKey,
    required this.appId,
    required this.messagingSenderId,
    required this.projectId,
  });
}
EOF

echo "✅ Setup complete!"
echo ""
echo "Next steps:"
echo "1. Configure Firebase: flutterfire configure"
echo "2. Update wrangler.toml with your Cloudflare account ID"
echo "3. Run locally: flutter run"
echo "4. Deploy worker: npm run deploy"
echo ""
echo "Happy coding! 🎉"
echo "[Fred Smart]"
