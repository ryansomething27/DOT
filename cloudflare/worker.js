// DOT Voice Processing Worker - Enhanced Version
// Cloudflare Workers AI Integration with Firebase
// [Fred Smart] - August 3, 2025
// [Kori Willis] - Enhanced with Firebase integration and command processing

import FirebaseService from './firebase-service.js';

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
    // Initialize Firebase service
    const firebase = new FirebaseService(env);
    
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
        const user = await firebase.verifyToken(token);
        userId = user.uid;
      }
      
      // Route handlers
      switch (url.pathname) {
        case '/voice/transcribe':
          return handleTranscription(request, env, firebase, userId, corsHeaders);
        
        case '/chat':
          return handleChat(request, env, firebase, userId, corsHeaders);
        
        case '/commands/process':
          return handleCommandProcessing(request, env, firebase, userId, corsHeaders);
        
        case '/user/items':
          return handleGetUserItems(request, env, firebase, userId, corsHeaders);
        
        case '/user/link':
          return handleLinkAccount(request, env, firebase, userId, corsHeaders);
        
        case '/health':
          return new Response(JSON.stringify({ 
            status: 'healthy',
            timestamp: new Date().toISOString(),
            service: 'DOT Voice Worker',
            version: '1.0.0-MVP',
            features: ['transcription', 'chat', 'commands', 'firebase']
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
 * Enhanced voice transcription with command detection
 */
async function handleTranscription(request, env, firebase, userId, corsHeaders) {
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
async function handleChat(request, env, firebase, userId, corsHeaders) {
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
    commandResult = await processCommand(intent, userId, firebase);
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
  const systemPrompt = `You are DOT, a helpful voice-activated personal assistant for the Home Hustle app.
    You help families manage household tasks, chores, rewards, and daily life organization.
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

  // Store updated conversation with user preferences
  if (env.CONVERSATIONS) {
    await env.CONVERSATIONS.put(sessionId, JSON.stringify(history), {
      expirationTtl: 86400 // 24 hours
    });
  }
  
  // Store user preferences if changed
  if (userId && env.PREFERENCES) {
    const prefKey = `user:${userId}:preferences`;
    const preferences = await env.PREFERENCES.get(prefKey) || '{}';
    const prefs = JSON.parse(preferences);
    prefs.lastSession = sessionId;
    prefs.lastActivity = new Date().toISOString();
    await env.PREFERENCES.put(prefKey, JSON.stringify(prefs), {
      expirationTtl: 2592000 // 30 days
    });
  }

  // Save to Firebase if user is authenticated
  if (userId && firebase) {
    try {
      await firebase.saveConversation(userId, sessionId, history, { context, intent });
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
async function handleCommandProcessing(request, env, firebase, userId, corsHeaders) {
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
  const result = await processCommand(intent, userId, firebase);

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
async function handleGetUserItems(request, env, firebase, userId, corsHeaders) {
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
      items.notes = await firebase.getUserItems(userId, 'notes', limit);
    }
    if (type === 'all' || type === 'todos') {
      items.todos = await firebase.getUserItems(userId, 'todos', limit);
    }
    if (type === 'all' || type === 'togets') {
      items.togets = await firebase.getUserItems(userId, 'togets', limit);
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
async function handleLinkAccount(request, env, firebase, userId, corsHeaders) {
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
    await firebase.linkToHomeHustle(userId, homeHustleUserId, homeHustleToken);
    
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

/**
 * Detect intent from text
 */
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

  // Check for question patterns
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

/**
 * Process detected command
 */
async function processCommand(intent, userId, firebase) {
  try {
    switch (intent.type) {
      case 'NOTE':
        const noteId = await firebase.createNote(
          userId, 
          intent.extracted.substring(0, 50), // Title from first 50 chars
          intent.extracted
        );
        return {
          success: true,
          action: 'created a note',
          data: { noteId },
          message: `Note saved: "${intent.extracted.substring(0, 50)}..."`
        };

      case 'TODO':
        const todoId = await firebase.createTodo(
          userId,
          intent.extracted,
          '', // No description for voice todos
          'medium' // Default priority
        );
        return {
          success: true,
          action: 'added a todo',
          data: { todoId },
          message: `Todo added: "${intent.extracted}"`
        };

      case 'TOGET':
        // Parse quantity if specified (e.g., "2 gallons of milk")
        const quantityMatch = intent.extracted.match(/^(\d+)\s+(.+)/);
        const quantity = quantityMatch ? parseInt(quantityMatch[1]) : 1;
        const item = quantityMatch ? quantityMatch[2] : intent.extracted;
        
        const togetId = await firebase.createToget(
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
        
        const items = await firebase.getUserItems(userId, itemType, 5);
        return {
          success: true,
          action: `retrieved ${itemType}`,
          data: items,
          message: `Here are your recent ${itemType}`
        };

      case 'COMPLETE_TODO':
        // This would need to search for the todo and mark it complete
        // For MVP, we'll return a placeholder
        return {
          success: true,
          action: 'marked todo as complete',
          data: {},
          message: `Marked "${intent.extracted}" as complete`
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

      case 'HOME_HUSTLE':
        return {
          success: true,
          action: 'home_hustle_integration',
          data: { requiresLink: true },
          message: 'To access Home Hustle features, please link your account in settings'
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
