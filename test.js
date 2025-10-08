const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

console.log('🔧 Testing Setup...');
console.log('===================');

// Check environment
console.log('📋 Environment:');
console.log('   NODE_ENV:', process.env.NODE_ENV);
console.log('   PORT:', process.env.PORT);
console.log('   MONGODB_URI:', process.env.MONGODB_URI ? 'Set' : 'Not set');
console.log('   SESSION_SECRET:', process.env.SESSION_SECRET ? 'Set' : 'Not set');

// Test database connection
const mongoose = require('mongoose');

async function testDatabase() {
  console.log('\n🔗 Testing Database Connection...');
  
  const mongoURI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/secure_auth';
  
  try {
    await mongoose.connect(mongoURI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      serverSelectionTimeoutMS: 5000
    });
    console.log('✅ Database: Connected successfully!');
    await mongoose.connection.close();
  } catch (error) {
    console.log('❌ Database: Connection failed');
    console.log('   Error:', error.message);
    console.log('   💡 The app will use in-memory storage as fallback');
  }
}

// Test server startup
async function testServer() {
  console.log('\n🚀 Testing Server Startup...');
  try {
    const app = require('./server/app');
    console.log('✅ Server: App initialized successfully');
  } catch (error) {
    console.log('❌ Server: Initialization failed');
    console.log('   Error:', error.message);
  }
}

async function runTests() {
  await testDatabase();
  await testServer();
  
  console.log('\n🎯 Setup Complete!');
  console.log('   Run: npm run dev');
  console.log('   Visit: http://localhost:3000/login');
}

runTests();