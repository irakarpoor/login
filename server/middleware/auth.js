const isAuthenticated = (req, res, next) => {
  if (req.session && req.session.userId) {
    return next();
  }
  return res.status(401).json({ 
    success: false, 
    message: 'Authentication required' 
  });
};

const isGuest = (req, res, next) => {
  if (!req.session || !req.session.userId) {
    return next();
  }
  return res.redirect('/dashboard');
};

module.exports = { isAuthenticated, isGuest };