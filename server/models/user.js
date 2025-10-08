const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// In-memory storage fallback
let users = [];
let nextId = 1;

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: [true, 'Username is required'],
    unique: true,
    trim: true,
    minlength: [3, 'Username must be at least 3 characters long'],
    maxlength: [30, 'Username cannot exceed 30 characters'],
    match: [/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores']
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    trim: true,
    lowercase: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [8, 'Password must be at least 8 characters long']
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Hash password before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  
  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Compare password method
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Static method to check if MongoDB is connected
userSchema.statics.isMongoConnected = function() {
  return mongoose.connection.readyState === 1;
};

// Fallback methods for when MongoDB is not available
userSchema.statics.findOneFallback = async function(query) {
  if (this.isMongoConnected()) {
    return this.findOne(query);
  }
  
  const key = Object.keys(query)[0];
  const value = query[key];
  return users.find(user => user[key] === value) || null;
};

userSchema.statics.createFallback = async function(userData) {
  if (this.isMongoConnected()) {
    const user = new this(userData);
    return user.save();
  }
  
  // In-memory implementation
  const existingUser = users.find(u => 
    u.email === userData.email || u.username === userData.username
  );
  
  if (existingUser) {
    throw new Error('User already exists');
  }
  
  const user = {
    ...userData,
    _id: nextId.toString(),
    id: nextId.toString(),
    createdAt: new Date()
  };
  
  // Hash password
  const salt = await bcrypt.genSalt(12);
  user.password = await bcrypt.hash(userData.password, salt);
  
  users.push(user);
  nextId++;
  
  return {
    ...user,
    save: function() { return Promise.resolve(this); },
    toObject: function() { return this; }
  };
};

const User = mongoose.models.User || mongoose.model('User', userSchema);

// Export both the model and helper functions
module.exports = User;
module.exports._users = users; // For testing/development