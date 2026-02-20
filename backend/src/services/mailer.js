const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

async function sendOTPEmail(toEmail, otp) {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) return;
  try {
    await transporter.sendMail({
      from: process.env.SMTP_USER,
      to: toEmail,
      subject: 'Your OTP – Bookmark Saver',
      text: `Hi,\n\nYour verification code is: ${otp}\n\nThis code expires in 10 minutes. Do not share it with anyone.\n\nBest regards,\nBookmark Saver Team`,
    });
  } catch (err) {
    console.error('OTP email error:', err.message);
    throw err;
  }
}

async function sendWelcomeEmail(toEmail, userName) {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) return;
  try {
    const name = userName || 'User';
    await transporter.sendMail({
      from: process.env.SMTP_USER,
      to: toEmail,
      subject: 'Welcome to Bookmark Saver',
      text: `Hi ${name},\n\nWelcome to Bookmark Saver. We are pleased to have you on board.\n\nYou can now save, organize, and access your favourite links in one place. We hope you enjoy using our service.\n\nBest regards,\nBookmark Saver Team`,
    });
  } catch (err) {
    console.error('Welcome email error:', err.message);
  }
}

async function sendBookmarkDeletedEmail(toEmail, userName, bookmarkTitle, bookmarkUrl) {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) return;
  try {
    await transporter.sendMail({
      from: process.env.SMTP_USER,
      to: toEmail,
      subject: 'Bookmark Deleted – Bookmark Saver',
      text: `Hi Dear User,\n\nThis is to confirm that your bookmark has been deleted from your account.\n\nDetails:\nTitle: ${bookmarkTitle}\nURL: ${bookmarkUrl}\n\nIf you did not perform this action, please secure your account.\n\nBest regards,\nBookmark Saver Team`,
    });
  } catch (err) {
    console.error('Delete email error:', err.message);
  }
}

module.exports = { sendOTPEmail, sendWelcomeEmail, sendBookmarkDeletedEmail };
