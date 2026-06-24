const express = require('express');
const jwt = require('jsonwebtoken');
const fs = require('fs');
const path = require('path');
const adminAuth = require('../middleware/adminAuth');

const router = express.Router();

// POST /admin/login
router.post('/login', (req, res) => {
  const { username, password } = req.body;

  if (
    username === process.env.ADMIN_USERNAME &&
    password === process.env.ADMIN_PASSWORD
  ) {
    const token = jwt.sign({ username }, process.env.JWT_SECRET, { expiresIn: '2h' });
    return res.json({ token });
  }

  return res.status(401).json({ error: 'Invalid username or password' });
});

// GET /admin/me — lets the frontend verify a stored token is still valid
router.get('/me', adminAuth, (req, res) => {
  res.json({ username: req.admin.username });
});

// GET /admin/source/en — English locale file, used as reference text
// in the side-by-side review panel
router.get('/source/en', adminAuth, (req, res) => {
  const filePath = path.join(__dirname, '..', 'locales', 'en.json');

  fs.readFile(filePath, 'utf8', (err, data) => {
    if (err) return res.status(500).json({ error: 'Could not read English source file' });
    try {
      res.json(JSON.parse(data));
    } catch {
      res.status(500).json({ error: 'English source file is malformed' });
    }
  });
});

module.exports = router;