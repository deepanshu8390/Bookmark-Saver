const express = require('express');
const { authMiddleware } = require('../middleware/auth');
const Bookmark = require('../models/Bookmark');
const { createBookmarkSchema, updateBookmarkSchema, bulkDeleteSchema, pinSchema } = require('../validators/bookmark');
const { MAX_BOOKMARKS_PER_USER, MAX_PINNED } = require('../constants');
const { sendBookmarkDeletedEmail } = require('../services/mailer');
const User = require('../models/User');

const router = express.Router();
router.use(authMiddleware);

const getIo = (req) => req.app.get('io');
const emitToUser = (req, event, data) => {
  const io = getIo(req);
  if (io) io.to(req.user.id).emit(event, data);
};

router.get('/', async (req, res) => {
  try {
    const userId = req.user.id;
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 10));
    const skip = (page - 1) * limit;
    const search = (req.query.search || '').trim();
    const filter = req.query.filter;
    const sort = req.query.sort || 'newest';

    const q = { userId };
    if (search) {
      q.$or = [
        { title: new RegExp(search, 'i') },
        { url: new RegExp(search, 'i') },
      ];
    }
    if (filter === 'pinned') q.pinned = true;

    let sortOpt = { pinned: -1, createdAt: -1 };
    if (sort === 'oldest') sortOpt = { pinned: -1, createdAt: 1 };
    if (sort === 'title') sortOpt = { pinned: -1, title: 1 };

    const [items, total] = await Promise.all([
      Bookmark.find(q).sort(sortOpt).skip(skip).limit(limit).lean(),
      Bookmark.countDocuments(q),
    ]);

    return res.json({
      bookmarks: items,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// Case-insensitive duplicate check: title AND url must match (ignoring case)
router.get('/check-duplicate', async (req, res) => {
  try {
    const { title, url } = req.query;
    if (!title || !url) return res.json({ duplicate: false });
    const t = String(title).trim().toLowerCase();
    const u = String(url).trim().toLowerCase();
    const existing = await Bookmark.findOne({
      userId: req.user.id,
      $expr: {
        $and: [
          { $eq: [{ $toLower: '$title' }, t] },
          { $eq: [{ $toLower: '$url' }, u] }
        ]
      }
    });
    return res.json({ duplicate: !!existing });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const parsed = createBookmarkSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.errors?.[0]?.message || 'Validation failed' });
    }
    const { title, url } = parsed.data;
    const userId = req.user.id;
    const t = title.trim().toLowerCase();
    const u = url.trim().toLowerCase();

    // Case-insensitive duplicate check – block if same title+url exists
    const existing = await Bookmark.findOne({
      userId,
      $expr: {
        $and: [
          { $eq: [{ $toLower: '$title' }, t] },
          { $eq: [{ $toLower: '$url' }, u] }
        ]
      }
    });
    if (existing) {
      return res.status(400).json({ error: 'Bookmark already exists.' });
    }

    const count = await Bookmark.countDocuments({ userId });
    if (count >= MAX_BOOKMARKS_PER_USER) {
      return res.status(400).json({ error: `Maximum ${MAX_BOOKMARKS_PER_USER} bookmarks allowed. Delete some to add more.` });
    }

    const bookmark = await Bookmark.create({
      userId,
      title: title.trim(),
      url: url.trim(),
      pinned: false,
    });

    emitToUser(req, 'bookmark:created', bookmark);
    return res.status(201).json(bookmark);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.patch('/:id', async (req, res) => {
  try {
    const parsed = updateBookmarkSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.errors?.[0]?.message || 'Validation failed' });
    }
    const bookmark = await Bookmark.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      { $set: parsed.data },
      { new: true }
    );
    if (!bookmark) return res.status(404).json({ error: 'Bookmark not found' });
    emitToUser(req, 'bookmark:updated', bookmark);
    return res.json(bookmark);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.patch('/:id/pin', async (req, res) => {
  try {
    const parsed = pinSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'pinned boolean required' });
    const wantPin = parsed.data.pinned;

    if (wantPin) {
      const pinnedCount = await Bookmark.countDocuments({ userId: req.user.id, pinned: true });
      if (pinnedCount >= MAX_PINNED) {
        return res.status(400).json({ error: `You can pin at most ${MAX_PINNED} bookmarks.` });
      }
    }

    const bookmark = await Bookmark.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      { $set: { pinned: wantPin } },
      { new: true }
    );
    if (!bookmark) return res.status(404).json({ error: 'Bookmark not found' });
    emitToUser(req, 'bookmark:updated', bookmark);
    return res.json(bookmark);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const bookmark = await Bookmark.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
    if (!bookmark) return res.status(404).json({ error: 'Bookmark not found' });

    const user = await User.findById(req.user.id);
    if (user?.email) {
      sendBookmarkDeletedEmail(user.email, user.name, bookmark.title, bookmark.url).catch(() => {});
    }
    emitToUser(req, 'bookmark:deleted', { id: req.params.id });
    return res.json({ deleted: true });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.post('/bulk-delete', async (req, res) => {
  try {
    const parsed = bulkDeleteSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.errors?.[0]?.message || 'Validation failed' });
    }
    const ids = parsed.data.ids;
    const deleted = await Bookmark.find({ _id: { $in: ids }, userId: req.user.id });
    await Bookmark.deleteMany({ _id: { $in: ids }, userId: req.user.id });

    const user = await User.findById(req.user.id);
    if (user?.email) {
      for (const b of deleted) {
        sendBookmarkDeletedEmail(user.email, user.name, b.title, b.url).catch(() => {});
      }
    }
    emitToUser(req, 'bookmark:bulk-deleted', { ids });
    return res.json({ deleted: deleted.length });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

module.exports = router;
