const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const rateLimit = require('express-rate-limit');

require('dotenv').config();
const adminRoutes = require('./routes/admin');

const app = express();
const PORT = 3000;

app.use(cors());

app.use(express.json()); // needed to parse POST /admin/login body
app.use('/admin', adminRoutes);

const ALLOWED_LANGUAGES = ['en', 'bn', 'ar', 'fr', 'hi', 'sw', 'es', 'de', 'zh', 'ja', 'ru'];

const localeLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 100,
  message: { error: 'Too many requests, please try again later.' }
});

/// Returns true if the file's mtime is not newer than the
/// If-Modified-Since header — meaning the client's copy is still fresh.
function isNotModified(reqHeaders, mtime) {
  const ifModifiedSince = reqHeaders['if-modified-since'];
  if (!ifModifiedSince) return false;

  const sinceDate = new Date(ifModifiedSince);
  if (isNaN(sinceDate.getTime())) return false;

  // Compare at second resolution — HTTP dates don't carry milliseconds
  return Math.floor(mtime.getTime() / 1000) <= Math.floor(sinceDate.getTime() / 1000);
}

// GET /languages — manifest, with freshness support
app.get('/languages', (req, res) => {
  const manifestPath = path.join(__dirname, 'languages.json');

  fs.stat(manifestPath, (statErr, stats) => {
    if (statErr) {
      return res.status(500).json({ error: 'Could not load language manifest' });
    }

    if (isNotModified(req.headers, stats.mtime)) {
      return res.status(304).end();
    }

    fs.readFile(manifestPath, 'utf8', (err, data) => {
      if (err) {
        return res.status(500).json({ error: 'Could not read language manifest' });
      }
      try {
        const parsed = JSON.parse(data);
        res.set('Last-Modified', stats.mtime.toUTCString());
        res.json(parsed);
      } catch (parseErr) {
        console.error('Malformed languages.json:', parseErr.message);
        res.status(500).json({ error: 'Language manifest is malformed' });
      }
    });
  });
});

// GET /locales/:lang — translations, with whitelist, rate limit, and freshness support
app.get('/locales/:lang', localeLimiter, (req, res) => {
  const lang = req.params.lang;

  if (!ALLOWED_LANGUAGES.includes(lang)) {
    return res.status(400).json({ error: 'Unsupported language code' });
  }

  const filePath = path.join(__dirname, 'locales', `${lang}.json`);

  fs.stat(filePath, (statErr, stats) => {
    if (statErr) {
      return res.status(404).json({ error: 'Locale file not found' });
    }

    if (isNotModified(req.headers, stats.mtime)) {
      return res.status(304).end();
    }

    fs.readFile(filePath, 'utf8', (err, data) => {
      if (err) {
        return res.status(500).json({ error: 'Could not read locale file' });
      }
      try {
        const parsed = JSON.parse(data);
        res.set('Last-Modified', stats.mtime.toUTCString());
        res.json(parsed);
      } catch (parseErr) {
        console.error(`Malformed JSON in ${lang}.json:`, parseErr.message);
        res.status(500).json({ error: 'Locale file is malformed' });
      }
    });
  });
});

app.listen(PORT, () => {
  console.log(`Locale server running at http://localhost:${PORT}`);
});