
const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    // Check if MONGODB_URI is provided
    if (!process.env.MONGODB_URI) {
      throw new Error('MONGODB_URI is not defined in environment variables');
    }

    const conn = await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      serverSelectionTimeoutMS: 5000, // Timeout after 5 seconds
      socketTimeoutMS: 45000, // Close sockets after 45 seconds of inactivity
    });
    
    console.log(`MongoDB Connected: ${conn.connection.host}`);
    console.log(`Database: ${conn.connection.name}`);
    
  } catch (error) {
    console.error('Database connection error:', error.message);
    
    if (error.message.includes('MONGODB_URI is not defined')) {
      console.error('\n⚠️  Please set MONGODB_URI in your .env file');
      console.error('Format: mongodb+srv://username:password@cluster.mongodb.net/database');
    } else if (error.message.includes('bad auth') || error.message.includes('authentication failed')) {
      console.error('\n⚠️  Authentication failed. Check your MongoDB Atlas username and password.');
    } else if (error.message.includes('ECONNREFUSED')) {
      console.error('\n⚠️  Cannot connect to MongoDB. Please check:');
      console.error('1. Your MongoDB Atlas connection string');
      console.error('2. Your internet connection');
      console.error('3. If your IP is whitelisted in MongoDB Atlas');
    }
    
    process.exit(1);
  }
};

// Handle MongoDB connection events
mongoose.connection.on('connected', () => {
  console.log('Mongoose connected to DB');
});

mongoose.connection.on('error', (err) => {
  console.error('Mongoose connection error:', err);
});

mongoose.connection.on('disconnected', () => {
  console.log('Mongoose disconnected');
});

// Close the Mongoose connection when the app is terminated
process.on('SIGINT', async () => {
  await mongoose.connection.close();
  console.log('Mongoose connection closed through app termination');
  process.exit(0);
});

module.exports = connectDB;