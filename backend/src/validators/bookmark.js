const { z } = require('zod');

const urlSchema = z.string().url('Invalid URL').min(1);

const createBookmarkSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200),
  url: urlSchema,
});

const updateBookmarkSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  url: urlSchema.optional(),
});

const bulkDeleteSchema = z.object({
  ids: z.array(z.string()).min(1, 'At least one ID required'),
});

const pinSchema = z.object({
  pinned: z.boolean(),
});

module.exports = {
  createBookmarkSchema,
  updateBookmarkSchema,
  bulkDeleteSchema,
  pinSchema,
};
