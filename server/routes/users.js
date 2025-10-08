const express = require('express');
const router = express.Router();
const User = require('../models/user');
const { isAuthenticated } = require('../middleware/auth');
const { sanitizeInput } = require('../utils/security');

// Get user profile
router.get('/profile', isAuthenticated, async (req, res) => {
  try {
    const user = await User.findById(req.session.userId).select('-password');
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        createdAt: user.createdAt
      }
    });
  } catch (error) {
    console.error('Profile fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Update user profile
router.put('/profile', isAuthenticated, async (req, res) => {
  try {
    const { username } = req.body;
    
    // Sanitize input
    const sanitizedUsername = sanitizeInput(username);
    
    // Validate username
    if (!sanitizedUsername || sanitizedUsername.length < 3 || sanitizedUsername.length > 30) {
      return res.status(400).json({
        success: false,
        message: 'Username must be between 3 and 30 characters'
      });
    }

    if (!/^[a-zA-Z0-9_]+$/.test(sanitizedUsername)) {
      return res.status(400).json({
        success: false,
        message: 'Username can only contain letters, numbers, and underscores'
      });
    }

    // Check if username is already taken
    const existingUser = await User.findOne({ 
      username: sanitizedUsername,
      _id: { $ne: req.session.userId }
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'Username already taken'
      });
    }

    const user = await User.findByIdAndUpdate(
      req.session.userId,
      { username: sanitizedUsername },
      { new: true }
    ).select('-password');

    // Update session
    req.session.username = user.username;

    res.json({
      success: true,
      message: 'Profile updated successfully',
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        createdAt: user.createdAt
      }
    });
  } catch (error) {
    console.error('Profile update error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Delete user account
router.delete('/account', isAuthenticated, async (req, res) => {
  try {
    await User.findByIdAndDelete(req.session.userId);
    
    // Destroy session
    req.session.destroy((err) => {
      if (err) {
        console.error('Session destruction error:', err);
      }
      
      res.clearCookie('sessionId');
      res.json({
        success: true,
        message: 'Account deleted successfully'
      });
    });
  } catch (error) {
    console.error('Account deletion error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

module.exports = router;