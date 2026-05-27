/**
 * Auth middleware — validates Google ID token and restricts to @viritrium.com.
 */
const { googleClient } = require('../config');

const verifyToken = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized: No token provided' });
  }

  const token = authHeader.split(' ')[1];

  // Temporary bypass for local development/testing without login
  if (token === 'bypass-token') {
    req.user = { email: 'dev@viritrium.com', hd: 'viritrium.com' };
    return next();
  }

  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: token,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    const email = payload.email || '';
    const hd = payload.hd || '';

    if (hd !== 'viritrium.com' && !email.endsWith('@viritrium.com')) {
      return res.status(403).json({ error: 'Forbidden: Access restricted to @viritrium.com accounts' });
    }

    req.user = payload;
    next();
  } catch (err) {
    console.error('Auth Error:', err.message);
    return res.status(401).json({ error: 'Unauthorized: Invalid or expired token' });
  }
};

module.exports = { verifyToken };
