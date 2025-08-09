// DOT Backend Test Suite
// [Kori Willis] - August 3, 2025
// Run with: node test_endpoints.js

const BASE_URL = process.env.DOT_API_URL || 'http://localhost:8787';

// Color codes for terminal output
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m'
};

// Test utilities
function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

async function testEndpoint(name, method, path, body = null) {
  log(`\nTesting: ${name}`, 'blue');
  log(`${method} ${path}`, 'yellow');
  
  try {
    const options = {
      method,
      headers: {
        'Content-Type': 'application/json',
      }
    };
    
    if (body) {
      options.body = JSON.stringify(body);
    }
    
    const response = await fetch(`${BASE_URL}${path}`, options);
    const data = await response.json();
    
    if (response.ok) {
      log(`✓ Success (${response.status})`, 'green');
      console.log('Response:', JSON.stringify(data, null, 2));
      return { success: true, data };
    } else {
      log(`✗ Failed (${response.status})`, 'red');
      console.log('Error:', data);
      return { success: false, error: data };
    }
  } catch (error) {
    log(`✗ Network Error: ${error.message}`, 'red');
    return { success: false, error: error.message };
  }
}

// Test suite
async function runTests() {
  log('\n================================', 'blue');
  log('DOT Backend Test Suite', 'blue');
  log('================================', 'blue');
  log(`Testing against: ${BASE_URL}`, 'yellow');
  
  const results = [];
  
  // Test 1: Health Check
  results.push(await testEndpoint(
    'Health Check',
    'GET',
    '/health'
  ));
  
  // Test 2: Chat Endpoint
  results.push(await testEndpoint(
    'Chat - Simple Query',
    'POST',
    '/chat',
    {
      message: 'Hello, what can you do?',
      sessionId: 'test-session-001'
    }
  ));
  
  // Test 3: Chat with Command
  results.push(await testEndpoint(
    'Chat - Note Command',
    'POST',
    '/chat',
    {
      message: 'Remember to buy milk tomorrow',
      sessionId: 'test-session-002'
    }
  ));
  
  // Test 4: Chat with Todo
  results.push(await testEndpoint(
    'Chat - Todo Command',
    'POST',
    '/chat',
    {
      message: 'Todo finish the DOT backend documentation',
      sessionId: 'test-session-003'
    }
  ));
  
  // Test 5: Chat with Shopping List
  results.push(await testEndpoint(
    'Chat - Shopping List',
    'POST',
    '/chat',
    {
      message: 'Buy 2 gallons of milk and bread',
      sessionId: 'test-session-004'
    }
  ));
  
  // Test 6: Command Processing
  results.push(await testEndpoint(
    'Direct Command Processing',
    'POST',
    '/commands/process',
    {
      command: 'Show my notes',
      intent: {
        type: 'LIST',
        extracted: 'notes'
      }
    }
  ));
  
  // Test 7: Get User Items (will fail without auth)
  results.push(await testEndpoint(
    'Get User Items (No Auth)',
    'GET',
    '/user/items?type=all'
  ));
  
  // Test 8: Voice Transcription (mock)
  // Note: Real audio file needed for actual test
  log('\n✓ Voice transcription endpoint requires audio file - skipping', 'yellow');
  
  // Summary
  log('\n================================', 'blue');
  log('Test Summary', 'blue');
  log('================================', 'blue');
  
  const successful = results.filter(r => r.success).length;
  const failed = results.filter(r => !r.success).length;
  
  log(`Total Tests: ${results.length}`, 'yellow');
  log(`✓ Passed: ${successful}`, 'green');
  log(`✗ Failed: ${failed}`, failed > 0 ? 'red' : 'green');
  
  // Intent detection verification
  const chatResults = results.slice(1, 5);
  log('\n================================', 'blue');
  log('Intent Detection Results', 'blue');
  log('================================', 'blue');
  
  chatResults.forEach(result => {
    if (result.data?.intent) {
      log(`Intent: ${result.data.intent.type} (${result.data.intent.confidence})`, 'green');
      log(`Extracted: "${result.data.intent.extracted}"`, 'yellow');
    }
  });
  
  log('\n[Kori Willis] - Test suite complete', 'blue');
}

// Run tests
runTests().catch(console.error);
