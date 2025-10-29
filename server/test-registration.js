import axios from 'axios';

// Test registration endpoint
async function testRegistration() {
  try {
    console.log('🧪 Testing registration endpoint...');
    
    const testData = {
      email: 'test.student@university.edu',
      password: 'TestPassword123',
      role: 'student',
      name: 'Test Student',
      rollNumber: 'CS2024001',
      className: 'B.Tech CSE',
      section: 'A',
      phoneNumber: '+91-9876543210'
    };

    console.log('📤 Sending registration request...');
    console.log('Data:', JSON.stringify(testData, null, 2));

    const response = await axios.post('http://localhost:5000/api/auth/register', testData, {
      headers: {
        'Content-Type': 'application/json'
      },
      timeout: 10000
    });

    console.log('✅ Registration successful!');
    console.log('Status:', response.status);
    console.log('Response:', response.data);

  } catch (error) {
    console.error('❌ Registration failed!');
    
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Error message:', error.response.data);
      console.error('Headers:', error.response.headers);
    } else if (error.request) {
      console.error('No response received:', error.request);
    } else {
      console.error('Error:', error.message);
    }
  }
}

// Test server health first
async function testServerHealth() {
  try {
    console.log('🏥 Testing server health...');
    const response = await axios.get('http://localhost:5000/api/health');
    console.log('✅ Server is running!');
    console.log('Health check:', response.data);
    return true;
  } catch (error) {
    console.error('❌ Server is not running or not accessible');
    console.error('Error:', error.message);
    return false;
  }
}

// Run tests
async function runTests() {
  console.log('🚀 Starting registration tests...\n');
  
  const isServerRunning = await testServerHealth();
  
  if (isServerRunning) {
    console.log('\n' + '='.repeat(50) + '\n');
    await testRegistration();
  } else {
    console.log('\n❌ Cannot test registration - server is not running');
    console.log('Please start the server first with: npm run dev');
  }
}

runTests();


