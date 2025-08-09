// DOT Voice Processing Worker - Complete Version with Firebase
// [Kori Willis] - August 4, 2025
// Full Firebase integration with voice processing

// Firebase Configuration
const firebaseConfig = {
  apiKey: "AlzaSyBbmlWzNcfMr75MkHHCrW-AOFhBTWnP78Y",
  authDomain: "digital-organizing-tool.firebaseapp.com",
  projectId: "digital-organizing-tool",
  storageBucket: "digital-organizing-tool.firebasestorage.app",
  messagingSenderId: "142363434534",
  appId: "1:142363434534:web:a8a792cf3297c4c90dd0e7"
};

// Command patterns for intent recognition
const COMMAND_PATTERNS = {
  NOTE: /^(note|remember|jot down|write down|save)\s+(.+)/i,
  TODO: /^(todo|task|remind me to|add task|need to)\s+(.+)/i,
  TOGET: /^(buy|shop|get|pick up|shopping list|add to list)\s+(.+)/i,
  COMPLETE_TODO: /^(complete|done|finish|mark done|check off)\s+(.+)/i,
  LIST: /^(show|list|what are my|display|get my)\s+(notes?|todos?|tasks?|shopping|togets?)/i,
  HELP: /^(help|what can you do|commands|how do i)/i,
  GREETING: /^(hello|hi|hey|good morning|good afternoon|good evening)/i,
  HOME_HUSTLE: /^(home hustle|check jobs|my chores|family tasks)/i
};

export default {
  async fetch(request, env, ctx) {
    // Enable CORS
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    };

    // Handle preflight requests
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }

    const url = new URL(request.url);
    
    try {
      // Extract auth token if present
      const authHeader = request.headers.get('Authorization');
      let userId = null;
      
      if (authHeader && authHeader.startsWith('Bearer ')) {
        const token = authHeader.substring(7);
        const user = await verifyToken(token);
        userId = user.uid;
      }
      
      // Route handlers
      switch (url.pathname) {
        case '/voice/transcribe':
          return handleTranscription(request, env, userId, corsHeaders);
        
        case '/chat':
          return handleChat(request, env, userId, corsHeaders);
        
        case '/commands/process':
          return handleCommandProcessing(request, env, userId, corsHeaders);
        
        case '/user/items':
          return handleGetUserItems(request, env, userId, corsHeaders);
        
        case '/user/link':
          return handleLinkAccount(request, env, userId, corsHeaders);
        
        case '/auth/anonymous':
          return handleAnonymousAuth(request, env, corsHeaders);
        
        case '/health':
          return new Response(JSON.stringify({ 
            status: 'healthy',
            timestamp: new Date().toISOString(),
            service: 'DOT Voice Worker',
            version: '2.0.0-Complete',
            features: ['transcription', 'chat', 'commands', 'firebase', 'auth'],
            environment: env.ENVIRONMENT || 'production'
          }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          });
        
        default:
          return new Response('Not Found', { 
            status: 404,
            headers: corsHeaders 
          });
      }
    } catch (error) {
      console.error('Worker error:', error);
      return new Response(JSON.stringify({ 
        error: 'Internal Server Error',
        message: error.message 
      }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }
  },
};

/**
 * Handle anonymous authentication
 */
async function handleAnonymousAuth(request, env, corsHeaders) {
  try {
    const response = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${firebaseConfig.apiKey}`,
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
    
    // Create user document in Firestore
    await createUserDocument(data.localId, {
      userId: data.localId,
      email: null,
      displayName: 'Anonymous User',
      isAnonymous: true,
      createdAt: new Date().toISOString(),
      lastActive: new Date().toISOString(),
      preferences: {
        voice: 'default',
        language: 'en-US',
        theme: 'light'
      },
      linkedToHomeHustle: false
    });

    return new Response(JSON.stringify({
      success: true,
      user: {
        uid: data.localId,
        isAnonymous: true
      },
      token: data.idToken,
      refreshToken: data.refreshToken,
      expiresIn: data.expiresIn
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  } catch (error) {
    return new Response(JSON.stringify({
      success: false,
      error: error.message
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
}

/**
 * Enhanced voice transcription with command detection
 */
async function handleTranscription(request, env, userId, corsHeaders) {
  const formData = await request.formData();
  const audioFile = formData.get('audio');
  const sessionId = formData.get('sessionId') || crypto.randomUUID();
  
  if (!audioFile) {
    return new Response(JSON.stringify({ error: 'No audio file provided' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }

  // Convert audio to array buffer
  const audioBuffer = await audioFile.arrayBuffer();
  
  // Use Cloudflare AI for transcription
  const response = await env.AI.run('@cf/openai/whisper', {
    audio: [...new Uint8Array(audioBuffer)],
  });

  // Detect command intent
  const intent = detectIntent(response.text);
  
  // Store in voice cache for quick access
  if (env.VOICE_CACHE) {
    const cacheKey = `voice:${sessionId}:${Date.now()}`;
    await env.VOICE_CACHE.put(cacheKey, JSON.stringify({
      text: response.text,
      intent: intent,
      timestamp: new Date().toISOString(),
      userId: userId || 'anonymous'
    }), {
      expirationTtl: 3600 // 1 hour cache
    });
  }

  return new Response(JSON.stringify({
    success: true,
    text: response.text,
    language: response.language,
    intent: intent,
    sessionId: sessionId,
    timestamp: new Date().toISOString()
  }), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  });
}

/**
 * Enhanced chat with context and command execution
 */
async function handleChat(request, env, userId, corsHeaders) {
  const { message, context, sessionId = crypto.randomUUID() } = await request.json();
  
  if (!message) {
    return new Response(JSON.stringify({ error: 'No message provided' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }

  // Detect intent and process command if applicable
  const intent = detectIntent(message);
  let commandResult = null;
  
  if (intent.type !== 'UNKNOWN' && userId) {
    commandResult = await processCommand(intent, userId);
  }

  // Get conversation history from KV
  let history = [];
  if (env.CONVERSATIONS) {
    const stored = await env.CONVERSATIONS.get(sessionId);
    if (stored) {
      history = JSON.parse(stored);
    }
  }

  // Prepare enhanced system prompt
  const systemPrompt = `You are DOT, a helpful voice-activated personal assistant.
    You help manage notes, todos, and shopping lists through voice commands.
    Be friendly, concise, and action-oriented.
    ${commandResult ? `You just successfully ${commandResult.action}. Confirm this to the user.` : ''}
    Current context: ${context || 'General assistance'}
    User has ${userId ? 'authenticated' : 'not authenticated'} status.`;

  // Use Cloudflare AI for response generation
  const aiResponse = await env.AI.run('@cf/meta/llama-2-7b-chat-int8', {
    messages: [
      { role: 'system', content: systemPrompt },
      ...history.map(h => ({ role: h.role, content: h.content })),
      { role: 'user', content: message }
    ],
    max_tokens: 256,
    temperature: 0.7,
  });

  // Update conversation history
  history.push(
    { role: 'user', content: message, timestamp: new Date().toISOString() },
    { role: 'assistant', content: aiResponse.response, timestamp: new Date().toISOString() }
  );

  // Keep last 20 messages
  if (history.length > 20) {
    history = history.slice(-20);
  }

  // Store updated conversation
  if (env.CONVERSATIONS) {
    await env.CONVERSATIONS.put(sessionId, JSON.stringify(history), {
      expirationTtl: 86400 // 24 hours
    });
  }

  // Save to Firebase if user is authenticated
  if (userId) {
    try {
      await saveConversation(userId, sessionId, history, { context, intent });
    } catch (error) {
      console.error('Failed to save conversation to Firebase:', error);
    }
  }

  return new Response(JSON.stringify({
    success: true,
    response: aiResponse.response,
    sessionId: sessionId,
    intent: intent,
    commandResult: commandResult,
    requiresAuth: !userId && intent.type !== 'UNKNOWN',
    timestamp: new Date().toISOString()
  }), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  });
}

/**
 * Process voice commands
 */
async function handleCommandProcessing(request, env, userId, corsHeaders) {
  if (!userId) {
    return new Response(JSON.stringify({ 
      error: 'Authentication required',
      message: 'Please sign in to use voice commands'
    }), {
      status: 401,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }

  const { command, intent: providedIntent } = await request.json();
  
  if (!command) {
    return new Response(JSON.stringify({ error: 'No command provided' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }

  const intent = providedIntent || detectIntent(command);
  const result = await processCommand(intent, userId);

  return new Response(JSON.stringify({
    success: result.success,
    action: result.action,
    data: result.data,
    message: result.message,
    timestamp: new Date().toISOString()
  }), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  });
}

/**
 * Get user's items (notes, todos, togets)
 */
async function handleGetUserItems(request, env, userId, corsHeaders) {
  if (!userId) {
    return new Response(JSON.stringify({ 
      error: 'Authentication required'
    }), {
      status: 401,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }

  const url = new URL(request.url);
  const type = url.searchParams.get('type') || 'all';
  const limit = parseInt(url.searchParams.get('limit') || '10');

  let items = {};

  try {
    if (type === 'all' || type === 'notes') {
      items.notes = await getUserItems(userId, 'notes', limit);
    }
    if (type === 'all' || type === 'todos') {
      items.todos = await getUserItems(userId, 'todos', limit);
    }
    if (type === 'all' || type === 'togets') {
      items.togets = await getUserItems(userId, 'togets', limit);
    }

    return new Response(JSON.stringify({
      success: true,
      items: items,
      timestamp: new Date().toISOString()
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  } catch (error) {
    return new Response(JSON.stringify({
      success: false,
      error: error.message
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
}

/**
 * Link DOT account to Home Hustle account
 */
async function handleLinkAccount(request, env, userId, corsHeaders) {
  if (!userId) {
    return new Response(JSON.stringify({ 
      error: 'Authentication required'
    }), {
      status: 401,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }

  const { homeHustleUserId, homeHustleToken } = await request.json();

  if (!homeHustleUserId || !homeHustleToken) {
    return new Response(JSON.stringify({ 
      error: 'Missing Home Hustle credentials'
    }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }

  try {
    await linkToHomeHustle(userId, homeHustleUserId, homeHustleToken);
    
    return new Response(JSON.stringify({
      success: true,
      message: 'Accounts successfully linked',
      timestamp: new Date().toISOString()
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  } catch (error) {
    return new Response(JSON.stringify({
      success: false,
      error: error.message
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
}

// Firebase Helper Functions

async function verifyToken(idToken) {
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

async function createUserDocument(userId, userData) {
  const user = {
    fields: objectToFirestoreFields(userData)
  };

  const response = await fetch(
    `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents/users/${userId}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(user)
    }
  );

  if (!response.ok) {
    throw new Error('Failed to create user document');
  }

  return userId;
}

async function saveConversation(userId, sessionId, messages, context) {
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
      context: { mapValue: { fields: objectToFirestoreFields(context) } },
      createdAt: { timestampValue: now },
      updatedAt: { timestampValue: now },
      expiresAt: { timestampValue: expiresAt }
    }
  };

  const response = await fetch(
    `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents/conversations`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(conversation)
    }
  );

  if (!response.ok) {
    console.error('Failed to save conversation:', await response.text());
    throw new Error('Failed to save conversation');
  }

  return conversationId;
}

async function createNote(userId, title, content, voiceCreated = true) {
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
    `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents/notes`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(note)
    }
  );

  if (!response.ok) {
    throw new Error('Failed to create note');
  }

  return noteId;
}

async function createTodo(userId, title, description = '', priority = 'medium', dueDate = null) {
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
    `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents/todos`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(todo)
    }
  );

  if (!response.ok) {
    throw new Error('Failed to create todo');
  }

  return todoId;
}

async function createToget(userId, item, quantity = 1, store = '', notes = '') {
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
    `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents/togets`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(toget)
    }
  );

  if (!response.ok) {
    throw new Error('Failed to create shopping item');
  }

  return togetId;
}

async function getUserItems(userId, collection, limit = 10) {
  const response = await fetch(
    `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents:runQuery`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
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
  return parseFirestoreDocuments(data);
}

async function linkToHomeHustle(dotUserId, homeHustleUserId, homeHustleToken) {
  const response = await fetch(
    `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents/users/${dotUserId}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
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

function detectIntent(text) {
  const normalizedText = text.toLowerCase().trim();

  for (const [type, pattern] of Object.entries(COMMAND_PATTERNS)) {
    const match = normalizedText.match(pattern);
    if (match) {
      return {
        type: type,
        confidence: 0.9,
        text: text,
        extracted: match[2] || match[0]
      };
    }
  }

  if (normalizedText.startsWith('what') || 
      normalizedText.startsWith('when') ||
      normalizedText.startsWith('where') ||
      normalizedText.startsWith('how')) {
    return {
      type: 'QUESTION',
      confidence: 0.7,
      text: text,
      extracted: text
    };
  }

  return {
    type: 'UNKNOWN',
    confidence: 0.0,
    text: text,
    extracted: text
  };
}

async function processCommand(intent, userId) {
  try {
    switch (intent.type) {
      case 'NOTE':
        const noteId = await createNote(
          userId, 
          intent.extracted.substring(0, 50),
          intent.extracted
        );
        return {
          success: true,
          action: 'created a note',
          data: { noteId },
          message: `Note saved: "${intent.extracted.substring(0, 50)}..."`
        };

      case 'TODO':
        const todoId = await createTodo(
          userId,
          intent.extracted,
          '',
          'medium'
        );
        return {
          success: true,
          action: 'added a todo',
          data: { todoId },
          message: `Todo added: "${intent.extracted}"`
        };

      case 'TOGET':
        const quantityMatch = intent.extracted.match(/^(\d+)\s+(.+)/);
        const quantity = quantityMatch ? parseInt(quantityMatch[1]) : 1;
        const item = quantityMatch ? quantityMatch[2] : intent.extracted;
        
        const togetId = await createToget(
          userId,
          item,
          quantity
        );
        return {
          success: true,
          action: 'added to shopping list',
          data: { togetId },
          message: `Added to shopping list: ${quantity} ${item}`
        };

      case 'LIST':
        const itemType = intent.extracted.includes('note') ? 'notes' :
                        intent.extracted.includes('todo') || intent.extracted.includes('task') ? 'todos' :
                        intent.extracted.includes('shop') || intent.extracted.includes('toget') ? 'togets' :
                        'all';
        
        const items = await getUserItems(userId, itemType, 5);
        return {
          success: true,
          action: `retrieved ${itemType}`,
          data: items,
          message: `Here are your recent ${itemType}`
        };

      case 'HELP':
        return {
          success: true,
          action: 'showing help',
          data: {
            commands: [
              'Say "note" or "remember" to create a note',
              'Say "todo" or "task" to add a todo',
              'Say "buy" or "get" to add to shopping list',
              'Say "show my notes/todos/shopping list" to view items',
              'Say "complete [task]" to mark a todo as done'
            ]
          },
          message: 'Here are the available commands'
        };

      case 'GREETING':
        return {
          success: true,
          action: 'greeting',
          data: {},
          message: 'Hello! How can I help you today?'
        };

      default:
        return {
          success: false,
          action: 'unknown',
          data: {},
          message: 'I didn\'t understand that command. Try saying "help" for available commands.'
        };
    }
  } catch (error) {
    console.error('Command processing error:', error);
    return {
      success: false,
      action: 'error',
      data: { error: error.message },
      message: 'Sorry, I encountered an error processing that command.'
    };
  }
}

// Helper functions for Firestore

function objectToFirestoreFields(obj) {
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
          values: value.map(v => valueToFirestoreField(v))
        }
      };
    } else if (typeof value === 'object' && value !== null) {
      fields[key] = {
        mapValue: { fields: objectToFirestoreFields(value) }
      };
    }
  }
  return fields;
}

function valueToFirestoreField(value) {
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
        values: value.map(v => valueToFirestoreField(v))
      }
    };
  }
  if (typeof value === 'object' && value !== null) {
    return {
      mapValue: { fields: objectToFirestoreFields(value) }
    };
  }
  return { nullValue: null };
}

function parseFirestoreDocuments(response) {
  const documents = [];
  for (const item of response) {
    if (item.document) {
      documents.push(parseFirestoreDocument(item.document));
    }
  }
  return documents;
}

function parseFirestoreDocument(doc) {
  const result = {};
  if (doc.fields) {
    for (const [key, value] of Object.entries(doc.fields)) {
      result[key] = parseFirestoreValue(value);
    }
  }
  return result;
}

function parseFirestoreValue(value) {
  if (value.stringValue !== undefined) return value.stringValue;
  if (value.integerValue !== undefined) return parseInt(value.integerValue);
  if (value.doubleValue !== undefined) return value.doubleValue;
  if (value.booleanValue !== undefined) return value.booleanValue;
  if (value.timestampValue !== undefined) return new Date(value.timestampValue);
  if (value.nullValue !== undefined) return null;
  if (value.arrayValue) {
    return value.arrayValue.values.map(v => parseFirestoreValue(v));
  }
  if (value.mapValue) {
    return parseFirestoreDocument({ fields: value.mapValue.fields });
  }
  return null;
}
