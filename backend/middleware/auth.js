const jwt = require('jsonwebtoken');

module.exports = function auth(req, res, next) {
  const authHeader = req.headers['authorization'];
  if (!authHeader) {
    return res.status(401).json({ error: 'Access denied. No token provided.' });
  }

  const token = authHeader.split(' ')[1];
  if (!token) {
    return res.status(401).json({ error: 'Access denied. Token malformed.' });
  }

  try {
    const secret = process.env.JWT_SECRET || 'ai-code-review-fallback-secret-2026';
    const decoded = jwt.verify(token, secret);
    req.user = decoded; // Contains id, email, name
    next();
  } catch (err) {
    res.status(401).json({ error: 'Invalid or expired token.' });
  }
};
