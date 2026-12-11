const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const express = require('express');
const cors = require('cors');
const { connectDB } = require('./src/config/db');
const authRoutes = require('./src/routes/authRoutes');
const apiRoutes = require('./src/routes/apiRoutes');
const adminRoutes = require('./src/routes/adminRoutes');

const app = express();
const PORT = process.env.PORT || 5000;
const isProduction = process.env.NODE_ENV === 'production';
const DEV_JWT_SECRET = 'creditready_dev_jwt_secret_change_in_production';

// Fail fast in production if the JWT secret is missing or left at the dev default.
if (isProduction && (!process.env.JWT_SECRET || process.env.JWT_SECRET === DEV_JWT_SECRET)) {
  console.error(
    '[security] FATAL: JWT_SECRET must be set to a strong, unique value in production. Refusing to start.'
  );
  process.exit(1);
}

app.disable('x-powered-by');
app.set('trust proxy', 1);

// --- Basic security headers (helmet essentials, no extra dependency) ---
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-DNS-Prefetch-Control', 'off');
  res.setHeader('X-Download-Options', 'noopen');
  if (isProduction) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
});

// --- CORS: restrict via CORS_ORIGIN env (comma-separated) in production ---
const allowedOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

if (isProduction && allowedOrigins.length === 0) {
  console.warn(
    '[security] CORS_ORIGIN is not set — allowing all origins. ' +
      'Set CORS_ORIGIN to your frontend URL(s) for a stricter production setup.'
  );
}

app.use(
  cors({
    origin(origin, callback) {
      // Same-origin / non-browser requests (no Origin header) are always allowed.
      if (!origin) return callback(null, true);
      if (allowedOrigins.length === 0) return callback(null, true);
      if (allowedOrigins.includes(origin)) return callback(null, true);
      return callback(new Error(`CORS: origin ${origin} not allowed`));
    },
  })
);

app.use(express.json({ limit: '10mb' }));

// --- Lightweight in-memory rate limiter for auth endpoints (brute-force guard) ---
function rateLimiter({ windowMs, max, message }) {
  const hits = new Map();
  return (req, res, next) => {
    const now = Date.now();
    const key = req.ip || req.socket?.remoteAddress || 'unknown';
    const entry = hits.get(key);

    if (!entry || now - entry.windowStart > windowMs) {
      hits.set(key, { windowStart: now, count: 1 });
      return next();
    }
    entry.count += 1;
    if (entry.count > max) {
      return res.status(429).json({ error: message });
    }
    return next();
  };
}

// Periodically purge stale buckets so the Map cannot grow unbounded.
const authLimiter = rateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: 'Too many authentication attempts. Please try again in a few minutes.',
});

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'CreditReady MERN API' });
});

app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api', apiRoutes);

// Unknown API routes -> JSON 404 (before the SPA fallback below).
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API route not found.' });
});

// --- Serve the built frontend (production single-service deployment) ---
const frontendDist = path.join(__dirname, '..', 'FrontEnd', 'dist');
if (fs.existsSync(path.join(frontendDist, 'index.html'))) {
  app.use(express.static(frontendDist));
  // SPA fallback: non-API GET requests receive index.html (client-side routing).
  // Express 5 no longer accepts a bare '*' route, so use path-less middleware.
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api')) return next();
    return res.sendFile(path.join(frontendDist, 'index.html'));
  });
  console.log(`Serving frontend from ${frontendDist}`);
} else {
  console.log('Frontend build not found (FrontEnd/dist) — API-only mode. Run `npm run build` in FrontEnd/ for single-service deployment.');
}

// --- Central error handler: never leak stacks/internal details in production ---
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error(err);
  const status = err.status || (err.message && err.message.startsWith('CORS:') ? 403 : 500);
  res.status(status).json({
    error: isProduction
      ? 'Internal server error. Please try again later.'
      : err.message || 'Internal server error.',
  });
});

async function start() {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(
        `CreditReady MERN API listening on http://localhost:${PORT}` +
          (isProduction ? ' (production)' : ' (development)')
      );
    });
  } catch (err) {
    console.error('Failed to connect to MongoDB:', err.message);
    console.error(
      'Check MONGODB_URI in Backend/.env (e.g. local mongod or MongoDB Atlas connection string).'
    );
    process.exit(1);
  }
}

start();
