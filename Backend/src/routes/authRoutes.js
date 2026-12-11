const express = require('express');
const User = require('../models/User');
const BusinessProfile = require('../models/BusinessProfile');
const { signToken, requireAuth } = require('../middleware/auth');

const router = express.Router();

router.post('/register', async (req, res) => {
  try {
    const { name, email, password, businessName, adminCode } = req.body || {};
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required.' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    const expectedAdminCode = process.env.ADMIN_INVITE_CODE || 'CREDITREADY_ADMIN';
    const role =
      adminCode && String(adminCode).trim() === expectedAdminCode ? 'admin' : 'sme';

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const resolvedBusinessName = String(
      businessName || `${String(name).trim()} Enterprise`
    ).trim();

    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password: String(password),
      businessName: resolvedBusinessName,
      role,
    });

    await BusinessProfile.create({
      user: user._id,
      businessName: resolvedBusinessName,
    });

    const token = signToken(user._id);
    res.status(201).json({
      token,
      user: user.toJSON(),
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Registration failed.' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select('+password');
    if (!user || !(await user.comparePassword(String(password)))) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = signToken(user._id);
    res.json({
      token,
      user: user.toJSON(),
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Login failed.' });
  }
});

router.post('/logout', requireAuth, (_req, res) => {
  // Stateless JWT logout; client discards token
  res.json({ ok: true });
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user.toJSON() });
});

router.put('/account', requireAuth, async (req, res) => {
  try {
    const { name, businessName } = req.body || {};
    if (name !== undefined && String(name).trim()) {
      req.user.name = String(name).trim();
    }
    if (businessName !== undefined && String(businessName).trim()) {
      req.user.businessName = String(businessName).trim();
      await BusinessProfile.findOneAndUpdate(
        { user: req.user._id },
        { $set: { businessName: req.user.businessName } }
      );
    }
    await req.user.save();
    res.json({ user: req.user.toJSON() });
  } catch (err) {
    res.status(400).json({ error: err.message || 'Failed to update account details.' });
  }
});

router.put('/password', requireAuth, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body || {};
    if (!currentPassword || !newPassword) {
      return res
        .status(400)
        .json({ error: 'Current password and new password are required.' });
    }
    if (String(newPassword).length < 6) {
      return res
        .status(400)
        .json({ error: 'New password must be at least 6 characters.' });
    }

    const userWithPass = await User.findById(req.user._id).select('+password');
    if (!userWithPass || !(await userWithPass.comparePassword(String(currentPassword)))) {
      return res.status(401).json({ error: 'Current password is incorrect.' });
    }

    userWithPass.password = String(newPassword);
    await userWithPass.save();
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ error: err.message || 'Failed to update password.' });
  }
});

module.exports = router;
