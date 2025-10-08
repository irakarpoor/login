const express = require('express');
const router = express.Router();
const User = require('../models/user');
const { validateSignup, validateLogin, handleValidationErrors } = require('../middleware/validation');
const { isGuest } = require('../middleware/auth');
const { authLimiter } = require('../middleware/security');
const { sanitizeInput } = require('../utils/security');

// Apply rate limiting to auth routes
router.use(authLimiter);

// Signup route
router.post('/signup', isGuest, validateSignup, handleValidationErrors, async (req, res) => {
  try {
    const { username, email, password } = req.body;
    
    // Sanitize inputs
    const sanitizedUsername = sanitizeInput(username);
    const sanitizedEmail = sanitizeInput(email);
    
    // Check if user already exists
    let existingUser;
    if (User.isMongoConnected()) {
      existingUser = await User.findOne({
        $or: [
          { email: sanitizedEmail },
          { username: sanitizedUsername }
        ]
      });
    } else {
      existingUser = await User.findOneFallback({
        $or: [
          { email: sanitizedEmail },
          { username: sanitizedUsername }
        ]
      });
    }
    
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'User with this email or username already exists'
      });
    }
    
    // Create new user
    let user;
    if (User.isMongoConnected()) {
      user = new User({
        username: sanitizedUsername,
        email: sanitizedEmail,
        password: password
      });
      await user.save();
    } else {
      user = await User.createFallback({
        username: sanitizedUsername,
        email: sanitizedEmail,
        password: password
      });
    }
    
    res.status(201).json({
      success: true,
      message: 'User created successfully'
    });
    
  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Internal server error'
    });
  }
});

// Login route
router.post('/login', isGuest, validateLogin, handleValidationErrors, async (req, res) => {
  try {
    const { email, password } = req.body;
    
    // Sanitize inputs
    const sanitizedEmail = sanitizeInput(email);
    
    // Find user
    let user;
    if (User.isMongoConnected()) {
      user = await User.findOne({ email: sanitizedEmail });
    } else {
      user = await User.findOneFallback({ email: sanitizedEmail });
    }

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }
    
    // Check password
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }
    
    // Regenerate session to prevent session fixation
    req.session.regenerate((err) => {
      if (err) {
        throw err;
      }
      
      // Store user info in session
      req.session.userId = user._id || user.id;
      req.session.username = user.username;
      req.session.email = user.email;
      
      res.json({
        success: true,
        message: 'Login successful',
        user: {
          id: user._id || user.id,
          username: user.username,
          email: user.email
        }
      });
    });
    
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Logout route
router.post('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({
        success: false,
        message: 'Logout failed'
      });
    }
    
    res.clearCookie('sessionId');
    res.json({
      success: true,
      message: 'Logout successful'
    });
  });
});

// Get current user
router.get('/me', (req, res) => {
  if (req.session.userId) {
    res.json({
      success: true,
      user: {
        id: req.session.userId,
        username: req.session.username,
        email: req.session.email
      }
    });
  } else {
    res.json({
      success: false,
      user: null
    });
  }
});

module.exports = router;