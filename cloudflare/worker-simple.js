// DOT Voice Processing Worker - Simplified MVP Version
// [Kori Willis] - August 3, 2025
// Single-file version for Cloudflare deployment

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
      // Route handlers
      switch (url.pathname) {
        case '/voice/transcribe':
          return handleTranscription(request, env, corsHeaders);
        
        case '/chat':
          return handleChat(request, env, corsHeaders);
        
        case '/health':
          return new Response(JSON.stringify({ 
            status: 'healthy',
            timestamp: new Date().toISOString(),
            service: 'DOT Voice Worker',
            version: '1.0.0-MVP',
            environment: env.ENVIRONMENT || 'development'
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
 * Handle voice transcription using Whisper model
 */
async function handleTranscription(request, env, corsHeaders) {
  const formData = await request.formData();
  const audioFile = formData.get('audio');
  const sessionId = formData.get('sessionId') || crypto.randomUUID();
  
  if (!audioFile) {
    return new Response(JSON.stringify({ error: 'No audio file provided' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }

  try {
    // Convert audio to array buffer
    const audioBuffer = await audioFile.arrayBuffer();
    
    // Use Cloudflare AI for transcription
    const response = await env.AI.run('@cf/openai/whisper', {
      audio: [...new Uint8Array(audioBuffer)],
    });

    // Detect command intent
    const intent = detectIntent(response.text);
    
    // Store in cache for quick access
    if (env.VOICE_CACHE) {
      const cacheKey = `voice:${sessionId}:${Date.now()}`;
      await env.VOICE_CACHE.put(cacheKey, JSON.stringify({
        text: response.text,
        intent: intent,
        timestamp: new Date().toISOString()
      }), {
        expirationTtl: 3600 // 1 hour cache
      });
    }

    return new Response(JSON.stringify({
      success: true,
      text: response.text,
      language: response.language || 'en',
      intent: intent,
      sessionId: sessionId,
      timestamp: new Date().toISOString()
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  } catch (error) {
    console.error('Transcription error:', error);
    return new Response(JSON.stringify({
      success: false,
      error: 'Transcription failed',
      message: error.message
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
}

/**
 * Handle chat interactions using LLM
 */
async function handleChat(request, env, corsHeaders) {
  const { message, context, sessionId = crypto.randomUUID() } = await request.json();
  
  if (!message) {
    return new Response(JSON.stringify({ error: 'No message provided' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }

  try {
    // Detect intent
    const intent = detectIntent(message);
    
    // Get conversation history from KV
    let history = [];
    if (env.CONVERSATIONS) {
      const stored = await env.CONVERSATIONS.get(sessionId);
      if (stored) {
        try {
          history = JSON.parse(stored);
        } catch (e) {
          history = [];
        }
      }
    }

    // Prepare the prompt with context
    const systemPrompt = `You are DOT, a helpful personal assistant for the Home Hustle app. 
      You help families manage household tasks, chores, and rewards. 
      Be friendly, concise, and helpful. 
      Current context: ${context || 'General assistance'}`;

    // Use Cloudflare AI for text generation
    const aiResponse = await env.AI.run('@cf/meta/llama-2-7b-chat-int8', {
      messages: [
        { role: 'system', content: systemPrompt },
        ...history.slice(-10).map(h => ({ role: h.role, content: h.content })),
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

    return new Response(JSON.stringify({
      success: true,
      response: aiResponse.response,
      sessionId: sessionId,
      intent: intent,
      timestamp: new Date().toISOString()
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  } catch (error) {
    console.error('Chat error:', error);
    return new Response(JSON.stringify({
      success: false,
      error: 'Chat processing failed',
      message: error.message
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
  if (!text) return { type: 'UNKNOWN', confidence: 0, text: '', extracted: '' };
  
  const normalizedText = text.toLowerCase().trim();
  
  // Command patterns
  const patterns = {
    NOTE: /^(note|remember|jot down|write down|save)\s+(.+)/i,
    TODO: /^(todo|task|remind me to|add task|need to)\s+(.+)/i,
    TOGET: /^(buy|shop|get|pick up|shopping list|add to list)\s+(.+)/i,
    COMPLETE: /^(complete|done|finish|mark done|check off)\s+(.+)/i,
    LIST: /^(show|list|what are my|display|get my)\s+(notes?|todos?|tasks?|shopping|togets?)/i,
    HELP: /^(help|what can you do|commands|how do i)/i,
    GREETING: /^(hello|hi|hey|good morning|good afternoon|good evening)/i,
  };

  for (const [type, pattern] of Object.entries(patterns)) {
    const match = text.match(pattern);
    if (match) {
      return {
        type: type,
        confidence: 0.9,
        text: text,
        extracted: match[2] || match[0]
      };
    }
  }

  // Check for questions
  if (normalizedText.startsWith('what') || 
      normalizedText.startsWith('when') ||
      normalizedText.startsWith('where') ||
      normalizedText.startsWith('how') ||
      normalizedText.startsWith('why')) {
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
