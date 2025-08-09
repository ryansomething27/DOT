// Firebase Configuration for DOT App
// [Kori Willis] - August 3, 2025

export const firebaseConfig = {
  apiKey: "AlzaSyBbmlWzNcfMr75MkHHCrW-AOFhBTWnP78Y",
  authDomain: "digital-organizing-tool.firebaseapp.com",
  projectId: "digital-organizing-tool",
  storageBucket: "digital-organizing-tool.firebasestorage.app",
  messagingSenderId: "142363434534",
  appId: "1:142363434534:web:a8a792cf3297c4c90dd0e7",
  measurementId: "G-MEASUREMENT_ID"
};

// Firestore Collections Schema
export const collections = {
  users: 'users',
  conversations: 'conversations',
  notes: 'notes',
  todos: 'todos',
  togets: 'togets',
  voiceCache: 'voice_cache',
  sessions: 'sessions'
};

// Security Rules Template
export const securityRules = `
  rules_version = '2';
  service cloud.firestore {
    match /databases/{database}/documents {
      // Anonymous users can only access their own data
      match /users/{userId} {
        allow read, write: if request.auth != null && request.auth.uid == userId;
      }
      
      // Conversations are user-scoped
      match /conversations/{conversationId} {
        allow read, write: if request.auth != null 
          && request.auth.uid == resource.data.userId;
      }
      
      // Notes/Todos/Togets are user-scoped
      match /{collection}/{docId} {
        allow read, write: if request.auth != null 
          && request.auth.uid == resource.data.userId
          && collection in ['notes', 'todos', 'togets'];
      }
      
      // Voice cache expires after 24 hours
      match /voice_cache/{cacheId} {
        allow read, write: if request.auth != null;
      }
      
      // Sessions for cross-device sync
      match /sessions/{sessionId} {
        allow read, write: if request.auth != null 
          && request.auth.uid == resource.data.userId;
      }
    }
  }
`;

// Data Models
export const dataModels = {
  user: {
    userId: '', // Firebase Auth UID
    email: '',
    displayName: '',
    isAnonymous: true,
    createdAt: null,
    lastActive: null,
    preferences: {
      voice: 'default',
      language: 'en-US',
      theme: 'light'
    },
    linkedToHomeHustle: false,
    homeHustleUserId: null
  },
  
  conversation: {
    conversationId: '',
    userId: '',
    sessionId: '',
    messages: [], // Array of {role, content, timestamp}
    context: {},
    createdAt: null,
    updatedAt: null,
    expiresAt: null // 24 hours from last update
  },
  
  note: {
    noteId: '',
    userId: '',
    title: '',
    content: '',
    category: 'general',
    tags: [],
    createdAt: null,
    updatedAt: null,
    voiceCreated: false
  },
  
  todo: {
    todoId: '',
    userId: '',
    title: '',
    description: '',
    completed: false,
    priority: 'medium', // low, medium, high
    dueDate: null,
    createdAt: null,
    completedAt: null,
    voiceCreated: false
  },
  
  toget: {
    togetId: '',
    userId: '',
    item: '',
    quantity: 1,
    category: 'general',
    obtained: false,
    store: '',
    notes: '',
    createdAt: null,
    obtainedAt: null,
    voiceCreated: false
  },
  
  session: {
    sessionId: '',
    userId: '',
    deviceInfo: {},
    lastActivity: null,
    activeConversation: null,
    preferences: {},
    expiresAt: null
  }
};

export default {
  firebaseConfig,
  collections,
  securityRules,
  dataModels
};
