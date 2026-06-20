const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const rateLimit = require('express-rate-limit');

const app = express();
const PORT = 3000;

app.use(cors());

// Whitelist of allowed language codes — prevents path traversal attacks
const ALLOWED_LANGUAGES = ['en', 'bn', 'ar', 'fr', 'hi'];

// Rate limiter — max 100 requests per minute per IP on locale endpoints
const localeLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 100,
  message: { error: 'Too many requests, please try again later.' }
});

// GET /languages — returns the manifest of supported languages
app.get('/languages', (req, res) => {
  const manifestPath = path.join(__dirname, 'languages.json');
  fs.readFile(manifestPath, 'utf8', (err, data) => {
    if (err) {
      return res.status(500).json({ error: 'Could not load language manifest' });
    }
    res.json(JSON.parse(data));
  });
});

// GET /locales/:lang — returns translations for a specific language
app.get('/locales/:lang', localeLimiter, (req, res) => {
  const lang = req.params.lang;

  // Validate against whitelist — reject anything not explicitly allowed
  if (!ALLOWED_LANGUAGES.includes(lang)) {
    return res.status(400).json({ error: 'Unsupported language code' });
  }

  const filePath = path.join(__dirname, 'locales', `${lang}.json`);

  fs.stat(filePath, (statErr, stats) => {
    if (statErr) {
      return res.status(404).json({ error: 'Locale file not found' });
    }

    fs.readFile(filePath, 'utf8', (err, data) => {
      if (err) {
        return res.status(500).json({ error: 'Could not read locale file' });
      }
      res.json(JSON.parse(data));
    });
  });
});

app.listen(PORT, () => {
  console.log(`Locale server running at http://localhost:${PORT}`);
});