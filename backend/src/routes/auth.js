const express = require('express');
const bcrypt = require('bcryptjs');
const { db } = require('../db');
const { signToken, requireAuth, publicUser } = require('../auth');

const router = express.Router();

function validEmail(e) {
  return typeof e === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
}

// POST /auth/signup  { name, email, password }
router.post('/signup', async (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name || !validEmail(email) || !password || password.length < 6) {
    return res.status(400).json({ error: 'Provide name, valid email and a 6+ char password' });
  }
  if (await db.findUserByEmail(email)) {
    return res.status(409).json({ error: 'An account with this email already exists' });
  }
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await db.createUser({ name, email, passwordHash });
  return res.status(201).json({ token: signToken(user), user: publicUser(user) });
});

// POST /auth/login  { email, password }
router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  const user = await db.findUserByEmail(email || '');
  if (!user || !user.passwordHash) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }
  const ok = await bcrypt.compare(password || '', user.passwordHash);
  if (!ok) return res.status(401).json({ error: 'Invalid email or password' });
  return res.json({ token: signToken(user), user: publicUser(user) });
});

// POST /auth/google  { idToken }
// Verifies a real Google ID token, then finds/creates the user.
// Set GOOGLE_CLIENT_IDS (comma-separated web/android/ios client IDs) in env.
const { OAuth2Client } = require('google-auth-library');
const googleClient = new OAuth2Client();
const GOOGLE_AUDIENCE = (process.env.GOOGLE_CLIENT_IDS || '').split(',').map((s) => s.trim()).filter(Boolean);

router.post('/google', async (req, res) => {
  const { idToken } = req.body || {};
  if (!idToken) return res.status(400).json({ error: 'idToken is required' });
  if (GOOGLE_AUDIENCE.length === 0) {
    return res.status(500).json({ error: 'Google sign-in not configured. Set GOOGLE_CLIENT_IDS in the backend .env' });
  }
  let payload;
  try {
    const ticket = await googleClient.verifyIdToken({ idToken, audience: GOOGLE_AUDIENCE });
    payload = ticket.getPayload();
  } catch (e) {
    return res.status(401).json({ error: 'Invalid Google token' });
  }
  const googleId = payload.sub;
  const email = payload.email;
  const name = payload.name || (email ? email.split('@')[0] : 'User');
  if (!googleId || !email) return res.status(400).json({ error: 'Google profile incomplete' });

  let user = (await db.findUserByGoogleId(googleId)) || (await db.findUserByEmail(email));
  if (!user) {
    user = await db.createUser({ name, email, googleId });
  } else if (!user.googleId) {
    await db.updateUser(user.id, { googleId });
  }
  return res.json({ token: signToken(user), user: publicUser(user) });
});

// GET /auth/me
router.get('/me', requireAuth, (req, res) => {
  res.json({ user: publicUser(req.user) });
});

module.exports = router;
