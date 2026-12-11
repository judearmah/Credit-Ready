const jwt = require('jsonwebtoken');
const User = require('../models/User');

const DEV_JWT_SECRET = 'creditready_dev_jwt_secret_change_in_production';

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  const isProduction = process.env.NODE_ENV === 'production';

  if (!secret || secret === DEV_JWT_SECRET) {
    if (isProduction) {
      throw new Error(
        'JWT_SECRET must be set to a strong, unique value in production (the development default is not allowed).'
      );
    }
    if (!secret) {
      console.warn('[security] JWT_SECRET not set — using insecure development fallback. Set JWT_SECRET in Backend/.env.');
    } else {
      console.warn('[security] JWT_SECRET is the known development default — set a unique JWT_SECRET in Backend/.env.');
    }
    return DEV_JWT_SECRET;
  }
  return secret;
}

function signToken(userId) {
  return jwt.sign({ sub: userId.toString() }, getJwtSecret(), {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!token) {
      return res.status(401).json({ error: 'Authentication required. Please sign in.' });
    }

    const decoded = jwt.verify(token, getJwtSecret());
    const user = await User.findById(decoded.sub);
    if (!user) {
      return res.status(401).json({ error: 'User no longer exists. Please sign in again.' });
    }

    req.user = user;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired JWT token. Please sign in again.' });
  }
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required.' });
  }
  next();
}

module.exports = {
  signToken,
  requireAuth,
  requireAdmin,
};
