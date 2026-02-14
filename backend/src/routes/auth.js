const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { verifyGoogleToken } = require('../middleware/auth');
const { sendWelcomeEmail } = require('../services/mailer');

const router = express.Router();

router.post('/google', async (req, res) => {
  try {
    const { token: idToken } = req.body;
    if (!idToken) return res.status(400).json({ error: 'Google token required' });

    const payload = await verifyGoogleToken(idToken);
    const { sub: googleId, email, name, picture } = payload;

    let user = await User.findOne({ googleId });
    const isNewUser = !user;
    if (!user) {
      user = await User.create({ googleId, email, name: name || email, photo: picture || '' });
      sendWelcomeEmail(email, name).catch(() => {});
    } else {
      await User.updateOne(
        { _id: user._id },
        { $set: { name: name || user.name, photo: picture || user.photo, email } }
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
      },
      isNewUser,
    });
  } catch (err) {
    console.error('Auth error:', err);
    return res.status(401).json({ error: 'Invalid Google token' });
  }
});

module.exports = router;
