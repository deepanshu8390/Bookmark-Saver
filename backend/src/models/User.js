const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  googleId: { type: String, default: null, sparse: true },
  email: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  photo: { type: String, default: '' },
  username: { type: String, default: null, sparse: true },
  password: { type: String, default: null },
}, { timestamps: true });

userSchema.index({ googleId: 1 }, { sparse: true });
userSchema.index({ username: 1 }, { sparse: true });

module.exports = mongoose.model('User', userSchema);
