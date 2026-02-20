const express = require('express');
const { authMiddleware } = require('../middleware/auth');
const User = require('../models/User');
const Bookmark = require('../models/Bookmark');

const router = express.Router();
router.use(authMiddleware);

router.get('/profile', async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-googleId -password');
    if (!user) return res.status(404).json({ error: 'User not found' });
    const bookmarkCount = await Bookmark.countDocuments({ userId: req.user.id });
    return res.json({
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        photo: user.photo || '',
        username: user.username || null,
      },
      bookmarkCount,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

module.exports = router;
