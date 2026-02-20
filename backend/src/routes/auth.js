const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { verifyGoogleToken } = require('../middleware/auth');
const { sendOTPEmail, sendWelcomeEmail } = require('../services/mailer');

const router = express.Router();

const OTP_EXPIRY_MS = 10 * 60 * 1000;
const pendingSignups = new Map();

function generateOTP() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

router.post('/signup', async (req, res) => {
  try {
    const { name, email, username, password } = req.body;
    if (!name || !email || !username || !password) {
      return res.status(400).json({ error: 'Name, email, username and password are required' });
    }
    const emailTrim = email.trim().toLowerCase();
    const usernameTrim = username.trim();
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const existingEmail = await User.findOne({ email: emailTrim });
    if (existingEmail) return res.status(400).json({ error: 'Email already registered' });
    const existingUsername = await User.findOne({ username: usernameTrim });
    if (existingUsername) return res.status(400).json({ error: 'Username already taken' });

    const otp = generateOTP();
    const passwordHash = await bcrypt.hash(password, 10);
    pendingSignups.set(emailTrim, {
      otp,
      expiresAt: Date.now() + OTP_EXPIRY_MS,
      name: name.trim(),
      username: usernameTrim,
      passwordHash,
    });

    await sendOTPEmail(emailTrim, otp);
    return res.json({ message: 'OTP sent to your email' });
  } catch (err) {
    console.error('Signup error:', err);
    return res.status(500).json({ error: err.message || 'Failed to send OTP' });
  }
});

router.post('/verify-otp', async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) {
      return res.status(400).json({ error: 'Email and OTP are required' });
    }
    const emailTrim = email.trim().toLowerCase();
    const pending = pendingSignups.get(emailTrim);
    if (!pending) return res.status(400).json({ error: 'Invalid or expired OTP. Please sign up again.' });
    if (Date.now() > pending.expiresAt) {
      pendingSignups.delete(emailTrim);
      return res.status(400).json({ error: 'OTP expired. Please request a new one.' });
    }
    if (pending.otp !== String(otp).trim()) {
      return res.status(400).json({ error: 'Invalid OTP' });
    }

    const user = await User.create({
      email: emailTrim,
      name: pending.name,
      username: pending.username,
      password: pending.passwordHash,
    });
    pendingSignups.delete(emailTrim);

    sendWelcomeEmail(emailTrim, pending.name).catch(() => {});

    const token = jwt.sign(
      { id: user._id.toString(), email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.json({
      token,
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        photo: user.photo || '',
        username: user.username,
      },
    });
  } catch (err) {
    console.error('Verify OTP error:', err);
    return res.status(500).json({ error: err.message || 'Verification failed' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { emailOrUsername, password } = req.body;
    if (!emailOrUsername || !password) {
      return res.status(400).json({ error: 'Email/username and password are required' });
    }
    const key = emailOrUsername.trim();
    const isEmail = key.includes('@');
    const user = await User.findOne(
      isEmail ? { email: key.toLowerCase() } : { username: key }
    );
    if (!user || !user.password) {
      return res.status(401).json({ error: 'Invalid email/username or password' });
    }
    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(401).json({ error: 'Invalid email/username or password' });

    const token = jwt.sign(
      { id: user._id.toString(), email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.json({
      token,
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        photo: user.photo || '',
        username: user.username,
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: err.message || 'Login failed' });
  }
});

router.post('/google', async (req, res) => {
  try {
    const { token: idToken } = req.body;
    if (!idToken) return res.status(400).json({ error: 'Google token required' });

    const payload = await verifyGoogleToken(idToken);
    const { sub: googleId, email, name, picture } = payload;
    const emailLower = (email || '').toLowerCase();

    let user = await User.findOne({ googleId });
    if (!user) {
      user = await User.findOne({ email: emailLower });
      if (user) {
        user.googleId = googleId;
        user.name = name || user.name;
        user.photo = picture || user.photo;
        await user.save();
      }
    }
    const isNewUser = !user;
    if (!user) {
      user = await User.create({
        googleId,
        email: emailLower,
        name: name || emailLower,
        photo: picture || '',
      });
      sendWelcomeEmail(emailLower, name).catch(() => {});
    } else {
      await User.updateOne(
        { _id: user._id },
        { $set: { name: name || user.name, photo: picture || user.photo, email: emailLower } }
      );
      user = await User.findById(user._id);
    }

    const jwtToken = jwt.sign(
      { id: user._id.toString(), email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.json({
      token: jwtToken,
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        photo: user.photo,
        username: user.username || null,
      },
      isNewUser,
    });
  } catch (err) {
    console.error('Auth error:', err);
    return res.status(401).json({ error: 'Invalid Google token' });
  }
});

module.exports = router;
