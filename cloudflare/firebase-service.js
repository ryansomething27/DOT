// Firebase Integration Module for Cloudflare Worker
// [Kori Willis] - August 3, 2025

import { firebaseConfig, collections, dataModels } from './firebase-config.js';

/**
 * Firebase REST API wrapper for Cloudflare Workers
 * Since Workers don't support Firebase SDK, we use REST API
 */
class FirebaseService {
  constructor(env) {
    this.apiKey = env.FIREBASE_API_KEY || firebaseConfig.apiKey;
    this.projectId = 'digital-organizing-tool';
    this.authUrl = `https://identitytoolkit.googleapis.com/v1`;
    this.firestoreUrl = `https://firestore.googleapis.com/v1/projects/${this.projectId}/databases/(default)/documents`;
  }

  /**
   * Create or get anonymous user
   */
  async getAnonymousAuth() {
    const response = await fetch(
      `${this.authUrl}/accounts:signUp?key=${this.apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ returnSecureToken: true })
      }
    );

    if (!response.ok) {
      throw new Error('Failed to create anonymous user');
    }

    const data = await response.json();
    return {
      uid: data.localId,
      idToken: data.idToken,
      refreshToken: data.refreshToken,
      expiresIn: data.expiresIn
    };
  }

  /**
   * Verify Firebase ID token
   */
  async verifyToken(idToken) {
    // In production, implement proper token verification
    // For MVP, we'll trust the token and extract the user ID
    try {
      const payload = JSON.parse(atob(idToken.split('.')[1]));
      return {
        uid: payload.sub,
        email: payload.email || null,
        isAnonymous: !payload.email
      };
    } catch (error) {
      throw new Error('Invalid token');
    }
  }

  /**
   * Store conversation in Firestore
   */
  async saveConversation(userId, sessionId, messages, context) {
    const conversationId = crypto.randomUUID();
    const now = new Date().toISOString();
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    const conversation = {
      fields: {
        conversationId: { stringValue: conversationId },
        userId: { stringValue: userId },
        sessionId: { stringValue: sessionId },
        messages: {
          arrayValue: {
            values: messages.map(msg => ({
              mapValue: {
                fields: {
                  role: { stringValue: msg.role },
                  content: { stringValue: msg.content },
                  timestamp: { timestampValue: msg.timestamp || now }
                }
              }
            }))
          }
        },
        context: { mapValue: { fields: this.objectToFirestoreFields(context) } },
        createdAt: { timestampValue: now },
        updatedAt: { timestampValue: now },
        expiresAt: { timestampValue: expiresAt }
      }
    };

    const response = await fetch(
      `${this.firestoreUrl}/${collections.conversations}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${await this.getServiceAccountToken()}`
        },
        body: JSON.stringify(conversation)
      }
    );

    if (!response.ok) {
      console.error('Failed to save conversation:', await response.text());
      throw new Error('Failed to save conversation');
    }

    return conversationId;
  }

  /**
   * Create a note from voice command
   */
  async createNote(userId, title, content, voiceCreated = true) {
    const noteId = crypto.randomUUID();
    const now = new Date().toISOString();

    const note = {
      fields: {
        noteId: { stringValue: noteId },
        userId: { stringValue: userId },
        title: { stringValue: title },
        content: { stringValue: content },
        category: { stringValue: 'general' },
        tags: { arrayValue: { values: [] } },
        createdAt: { timestampValue: now },
        updatedAt: { timestampValue: now },
        voiceCreated: { booleanValue: voiceCreated }
      }
    };

    const response = await fetch(
      `${this.firestoreUrl}/${collections.notes}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${await this.getServiceAccountToken()}`
        },
        body: JSON.stringify(note)
      }
    );

    if (!response.ok) {
      throw new Error('Failed to create note');
    }

    return noteId;
  }

  /**
   * Create a todo from voice command
   */
  async createTodo(userId, title, description = '', priority = 'medium', dueDate = null) {
    const todoId = crypto.randomUUID();
    const now = new Date().toISOString();

    const todo = {
      fields: {
        todoId: { stringValue: todoId },
        userId: { stringValue: userId },
        title: { stringValue: title },
        description: { stringValue: description },
        completed: { booleanValue: false },
        priority: { stringValue: priority },
        createdAt: { timestampValue: now },
        voiceCreated: { booleanValue: true }
      }
    };

    if (dueDate) {
      todo.fields.dueDate = { timestampValue: dueDate };
    }

    const response = await fetch(
      `${this.firestoreUrl}/${collections.todos}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${await this.getServiceAccountToken()}`
        },
        body: JSON.stringify(todo)
      }
    );

    if (!response.ok) {
      throw new Error('Failed to create todo');
    }

    return todoId;
  }

  /**
   * Create a shopping list item (toget)
   */
  async createToget(userId, item, quantity = 1, store = '', notes = '') {
    const togetId = crypto.randomUUID();
    const now = new Date().toISOString();

    const toget = {
      fields: {
        togetId: { stringValue: togetId },
        userId: { stringValue: userId },
        item: { stringValue: item },
        quantity: { integerValue: quantity },
        category: { stringValue: 'general' },
        obtained: { booleanValue: false },
        store: { stringValue: store },
        notes: { stringValue: notes },
        createdAt: { timestampValue: now },
        voiceCreated: { booleanValue: true }
      }
    };

    const response = await fetch(
      `${this.firestoreUrl}/${collections.togets}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${await this.getServiceAccountToken()}`
        },
        body: JSON.stringify(toget)
      }
    );

    if (!response.ok) {
      throw new Error('Failed to create shopping item');
    }

    return togetId;
  }

  /**
   * Get user's recent items
   */
  async getUserItems(userId, collection, limit = 10) {
    const response = await fetch(
      `${this.firestoreUrl}:runQuery`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${await this.getServiceAccountToken()}`
        },
        body: JSON.stringify({
          structuredQuery: {
            from: [{ collectionId: collection }],
            where: {
              fieldFilter: {
                field: { fieldPath: 'userId' },
                op: 'EQUAL',
                value: { stringValue: userId }
              }
            },
            orderBy: [
              {
                field: { fieldPath: 'createdAt' },
                direction: 'DESCENDING'
              }
            ],
            limit: limit
          }
        })
      }
    );

    if (!response.ok) {
      throw new Error(`Failed to get ${collection}`);
    }

    const data = await response.json();
    return this.parseFirestoreDocuments(data);
  }

  /**
   * Helper: Convert JS object to Firestore field format
   */
  objectToFirestoreFields(obj) {
    const fields = {};
    for (const [key, value] of Object.entries(obj)) {
      if (typeof value === 'string') {
        fields[key] = { stringValue: value };
      } else if (typeof value === 'number') {
        fields[key] = Number.isInteger(value) 
          ? { integerValue: value } 
          : { doubleValue: value };
      } else if (typeof value === 'boolean') {
        fields[key] = { booleanValue: value };
      } else if (value instanceof Date) {
        fields[key] = { timestampValue: value.toISOString() };
      } else if (Array.isArray(value)) {
        fields[key] = {
          arrayValue: {
            values: value.map(v => this.valueToFirestoreField(v))
          }
        };
      } else if (typeof value === 'object' && value !== null) {
        fields[key] = {
          mapValue: { fields: this.objectToFirestoreFields(value) }
        };
      }
    }
    return fields;
  }

  /**
   * Helper: Convert single value to Firestore field
   */
  valueToFirestoreField(value) {
    if (typeof value === 'string') return { stringValue: value };
    if (typeof value === 'number') {
      return Number.isInteger(value) 
        ? { integerValue: value } 
        : { doubleValue: value };
    }
    if (typeof value === 'boolean') return { booleanValue: value };
    if (value instanceof Date) return { timestampValue: value.toISOString() };
    if (Array.isArray(value)) {
      return {
        arrayValue: {
          values: value.map(v => this.valueToFirestoreField(v))
        }
      };
    }
    if (typeof value === 'object' && value !== null) {
      return {
        mapValue: { fields: this.objectToFirestoreFields(value) }
      };
    }
    return { nullValue: null };
  }

  /**
   * Helper: Parse Firestore documents to JS objects
   */
  parseFirestoreDocuments(response) {
    const documents = [];
    for (const item of response) {
      if (item.document) {
        documents.push(this.parseFirestoreDocument(item.document));
      }
    }
    return documents;
  }

  /**
   * Helper: Parse single Firestore document
   */
  parseFirestoreDocument(doc) {
    const result = {};
    if (doc.fields) {
      for (const [key, value] of Object.entries(doc.fields)) {
        result[key] = this.parseFirestoreValue(value);
      }
    }
    return result;
  }

  /**
   * Helper: Parse Firestore value
   */
  parseFirestoreValue(value) {
    if (value.stringValue !== undefined) return value.stringValue;
    if (value.integerValue !== undefined) return parseInt(value.integerValue);
    if (value.doubleValue !== undefined) return value.doubleValue;
    if (value.booleanValue !== undefined) return value.booleanValue;
    if (value.timestampValue !== undefined) return new Date(value.timestampValue);
    if (value.nullValue !== undefined) return null;
    if (value.arrayValue) {
      return value.arrayValue.values.map(v => this.parseFirestoreValue(v));
    }
    if (value.mapValue) {
      return this.parseFirestoreDocument({ fields: value.mapValue.fields });
    }
    return null;
  }

  /**
   * Get service account token (simplified for MVP)
   * In production, implement proper service account authentication
   */
  async getServiceAccountToken() {
    // For MVP, we'll use a simplified approach
    // In production, implement proper OAuth2 service account flow
    return 'SERVICE_ACCOUNT_TOKEN';
  }

  /**
   * Link DOT account to Home Hustle account
   */
  async linkToHomeHustle(dotUserId, homeHustleUserId, homeHustleToken) {
    // Verify the Home Hustle token
    // Update the DOT user record with the link
    const response = await fetch(
      `${this.firestoreUrl}/${collections.users}/${dotUserId}`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${await this.getServiceAccountToken()}`
        },
        body: JSON.stringify({
          fields: {
            linkedToHomeHustle: { booleanValue: true },
            homeHustleUserId: { stringValue: homeHustleUserId }
          }
        })
      }
    );

    if (!response.ok) {
      throw new Error('Failed to link accounts');
    }

    return true;
  }
}

export default FirebaseService;
