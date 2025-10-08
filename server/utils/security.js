const sanitizeHtml = require('sanitize-html');

// Sanitize user input to prevent XSS
const sanitizeInput = (input) => {
  if (typeof input === 'string') {
    return sanitizeHtml(input, {
      allowedTags: [], // No HTML tags allowed
      allowedAttributes: {}
    }).trim();
  }
  return input;
};

// Generate secure session ID
const generateSessionId = () => {
  return require('crypto').randomBytes(32).toString('hex');
};

// Validate password strength
const validatePasswordStrength = (password) => {
  const minLength = 8;
  const hasUpperCase = /[A-Z]/.test(password);
  const hasLowerCase = /[a-z]/.test(password);
  const hasNumbers = /\d/.test(password);
  const hasSpecialChar = /[@$!%*?&]/.test(password);
  
  return password.length >= minLength && 
         hasUpperCase && 
         hasLowerCase && 
         hasNumbers && 
         hasSpecialChar;
};

module.exports = {
  sanitizeInput,
  generateSessionId,
  validatePasswordStrength
};