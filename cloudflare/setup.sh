#!/bin/bash
# DOT Backend Setup Script
# [Kori Willis] - August 3, 2025

echo "================================"
echo "DOT Backend Setup - Cloudflare & Firebase"
echo "================================"

# Check if wrangler is installed
if ! command -v wrangler &> /dev/null; then
    echo "Installing Wrangler CLI..."
    npm install -g wrangler
fi

# Check if firebase-tools is installed
if ! command -v firebase &> /dev/null; then
    echo "Installing Firebase CLI..."
    npm install -g firebase-tools
fi

echo ""
echo "Step 1: Cloudflare Setup"
echo "------------------------"
echo "1. Login to Cloudflare:"
wrangler login

echo ""
echo "2. Create KV namespace for conversations:"
wrangler kv:namespace create CONVERSATIONS
echo "   Copy the namespace ID and update wrangler.toml"

echo ""
echo "Step 2: Firebase Setup"
echo "----------------------"
echo "1. Login to Firebase:"
firebase login

echo ""
echo "2. Initialize Firebase project:"
firebase init

echo ""
echo "3. Select the following:"
echo "   - Firestore"
echo "   - Functions (if needed)"
echo "   - Hosting (for web deployment)"

echo ""
echo "Step 3: Environment Variables"
echo "-----------------------------"
echo "Create a .env file with the following:"
cat << EOF > .env.example
# Cloudflare
CLOUDFLARE_ACCOUNT_ID=your_account_id
CLOUDFLARE_API_TOKEN=your_api_token
KV_NAMESPACE_ID=your_kv_namespace_id

# Firebase
FIREBASE_API_KEY=your_firebase_api_key
FIREBASE_PROJECT_ID=dot-app-homehustle
FIREBASE_SENDER_ID=your_sender_id
FIREBASE_APP_ID=your_app_id

# Service Account (for Firebase Admin)
FIREBASE_SERVICE_ACCOUNT_KEY=path_to_service_account.json
EOF

echo ""
echo "Step 4: Deploy Cloudflare Worker"
echo "--------------------------------"
echo "Run: wrangler publish"

echo ""
echo "Step 5: Firebase Security Rules"
echo "-------------------------------"
echo "Deploy security rules:"
echo "firebase deploy --only firestore:rules"

echo ""
echo "================================"
echo "Setup script complete!"
echo "================================"
echo ""
echo "Next steps:"
echo "1. Update wrangler.toml with your account details"
echo "2. Copy .env.example to .env and fill in your credentials"
echo "3. Run 'npm run deploy' to deploy the worker"
echo "4. Test the endpoints:"
echo "   - GET /health"
echo "   - POST /voice/transcribe"
echo "   - POST /chat"
echo ""
echo "[Kori Willis] - Backend infrastructure ready for deployment"
