const express = require('express');
const session = require('express-session');
const cookieParser = require('cookie-parser');
const csrf = require('csurf');
const path = require('path');
const connectDB = require('./config/database');
const { securityHeaders, sessionConfig, securityMiddleware, authLimiter, cookieSecurity } = require('./middleware/security');

// Initialize express app
const app = express();

// Connect to database
connectDB();

// Trust proxy (important for HTTPS behind reverse proxy)
app.set('trust proxy', 1);

// Enhanced security middleware
app.use(securityHeaders);
app.use(securityMiddleware);

// Body parsing middleware with limits
app.use(express.json({ 
  limit: '10kb',
  verify: (req, res, buf) => {
    try {
      JSON.parse(buf);
    } catch (e) {
      res.status(400).json({
        success: false,
        message: 'Invalid JSON payload'
      });
      throw new Error('Invalid JSON');
    }
  }
}));

app.use(express.urlencoded({ 
  extended: true, 
  limit: '10kb',
  parameterLimit: 10
}));

// Cookie parser with secret
app.use(cookieParser(process.env.COOKIE_SECRET || '12345ira6789kapoor12345ira6789kapoor12345ira6789kapoor12345ira6789kapoor12345ira6789kapoor12345ira6789kapoor12345ira6789kapoor12345ira6789kapoor'));

// Cookie security middleware
app.use(cookieSecurity);

// Enhanced session configuration
const MongoStore = require('connect-mongo');
// Simple session configuration for development
app.use(session({
  ...sessionConfig,
  // Remove the store property for development
  // store: undefined
}));

// CSRF protection
const csrfProtection = csrf({
  cookie: {
    secure: process.env.NODE_ENV === 'production', // Only secure in production
    httpOnly: true,
    sameSite: 'strict'
  }
});
app.use(csrfProtection);

// Serve static files with security headers
app.use('/css', express.static(path.join(__dirname, '../public/css'), {
  setHeaders: (res, path) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=3600');
  }
}));

app.use('/js', express.static(path.join(__dirname, '../public/js'), {
  setHeaders: (res, path) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=3600');
  }
}));

// Add CSRF token to all responses
app.use((req, res, next) => {
  res.locals.csrfToken = req.csrfToken();
  
  // Additional security headers for API responses
  if (req.path.startsWith('/api/')) {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
  }
  
  next();
});

// Apply rate limiting to auth routes
app.use('/api/auth', authLimiter);

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));

// CSRF token endpoint
app.get('/api/auth/csrf-token', csrfProtection, (req, res) => {
  res.json({ 
    csrfToken: req.csrfToken(),
    timestamp: Date.now()
  });
});

// Serve login page
app.get('/login', csrfProtection, (req, res) => {
  res.sendFile(path.join(__dirname, '../public/login.html'));
});

// Serve signup page
app.get('/signup', csrfProtection, (req, res) => {
  res.sendFile(path.join(__dirname, '../public/signup.html'));
});

// Serve dashboard (protected route example)
app.get('/dashboard', csrfProtection, (req, res) => {
  if (req.session.userId) {
    res.sendFile(path.join(__dirname, '../public/dashboard.html'));
  } else {
    res.redirect('/login');
  }
});

// Health check endpoint (without CSRF)
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
    https: req.secure
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  if (err.code === 'EBADCSRFTOKEN') {
    return res.status(403).json({
      success: false,
      message: 'Invalid CSRF token'
    });
  }
  
  // Don't leak error details in production
  if (process.env.NODE_ENV === 'production') {
    console.error('Production Error:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
  
  console.error('Error:', err);
  res.status(500).json({
    success: false,
    message: err.message
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found'
  });
});

module.exports = app;