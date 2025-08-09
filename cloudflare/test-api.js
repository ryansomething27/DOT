// DOT Backend API Test Suite
// [Kori Willis] - August 3, 2025

const API_BASE = 'https://dot-voice-worker.ryan-glomboske.workers.dev';
// For local testing: 'http://localhost:8787'

async function testHealth() {
  console.log('Testing /health endpoint...');
  try {
    const response = await fetch(`${API_BASE}/health`);
    const data = await response.json();
    console.log('✅ Health check:', data);
    return true;
  } catch (error) {
    console.error('❌ Health check failed:', error);
    return false;
  }
}

async function testChat() {
  console.log('\nTesting /chat endpoint...');
  try {
    const response = await fetch(`${API_BASE}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'Hello DOT, what can you help me with?',
        context: 'Testing',
        sessionId: 'test-session-001'
      })
    });
    const data = await response.json();
    console.log('✅ Chat response:', data.response);
    console.log('   Intent detected:', data.intent);
    return true;
  } catch (error) {
    console.error('❌ Chat test failed:', error);
    return false;
  }
}

async function testCommandProcessing() {
  console.log('\nTesting command processing...');
  
  const testCommands = [
    'note Remember to test the DOT backend',
    'todo Deploy the application to production',
    'buy milk and eggs',
    'show my notes'
  ];
  
  for (const command of testCommands) {
    try {
      const response = await fetch(`${API_BASE}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: command,
          sessionId: 'test-session-002'
        })
      });
      const data = await response.json();
      console.log(`✅ Command "${command}"`);
      console.log(`   Intent: ${data.intent.type} (confidence: ${data.intent.confidence})`);
    } catch (error) {
      console.error(`❌ Command failed: ${command}`, error);
    }
  }
  return true;
}

async function testVoiceTranscription() {
  console.log('\nTesting /voice/transcribe endpoint...');
  console.log('⚠️  Note: Requires actual audio file for full test');
  
  // Create a dummy audio file for testing
  const audioBlob = new Blob([new ArrayBuffer(1000)], { type: 'audio/wav' });
  const formData = new FormData();
  formData.append('audio', audioBlob, 'test.wav');
  formData.append('sessionId', 'test-session-003');
  
  try {
    const response = await fetch(`${API_BASE}/voice/transcribe`, {
      method: 'POST',
      body: formData
    });
    
    if (response.ok) {
      const data = await response.json();
      console.log('✅ Voice endpoint accessible');
      return true;
    } else {
      console.log('⚠️  Voice endpoint returned:', response.status);
      return false;
    }
  } catch (error) {
    console.error('❌ Voice test failed:', error);
    return false;
  }
}

async function runAllTests() {
  console.log('================================');
  console.log('DOT Backend API Test Suite');
  console.log('================================\n');
  console.log(`Testing API at: ${API_BASE}\n`);
  
  const results = [];
  
  results.push(await testHealth());
  results.push(await testChat());
  results.push(await testCommandProcessing());
  results.push(await testVoiceTranscription());
  
  console.log('\n================================');
  console.log('Test Results Summary');
  console.log('================================');
  
  const passed = results.filter(r => r).length;
  const total = results.length;
  
  console.log(`Tests passed: ${passed}/${total}`);
  
  if (passed === total) {
    console.log('🎉 All tests passed! Backend is ready.');
  } else {
    console.log('⚠️  Some tests failed. Check the logs above.');
  }
}

// Run tests if this file is executed directly
if (typeof window === 'undefined' && require.main === module) {
  runAllTests();
} else if (typeof window !== 'undefined') {
  // Browser environment
  runAllTests();
}

export { testHealth, testChat, testCommandProcessing, testVoiceTranscription, runAllTests };
