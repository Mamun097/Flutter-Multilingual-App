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


const ALLOWED_KEYS = [
  'appTitle', 'welcomeMessage', 'description', 'switchLanguage', 'footerNote',
  'featuresHeading', 'featuresSubheading', 'featureDropdown', 'featureCache',
  'featurePrefetch', 'featureRtl', 'featureFonts', 'featureFreshness', 'featureActive'
];

// POST /admin/generate-draft
// Body: { languageName: "Swahili", languageCode: "sw" }
router.post('/generate-draft', adminAuth, async (req, res) => {
  const { languageName, languageCode } = req.body;

  if (!languageName || !languageCode) {
    return res.status(400).json({ error: 'languageName and languageCode are required' });
  }

  if (!/^[a-z]{2}$/.test(languageCode)) {
    return res.status(400).json({ error: 'languageCode must be a 2-letter ISO 639-1 code' });
  }

  const enPath = path.join(__dirname, '..', 'locales', 'en.json');

  fs.readFile(enPath, 'utf8', async (err, data) => {
    if (err) return res.status(500).json({ error: 'Could not read English source' });

    let englishSource;
    try {
      englishSource = JSON.parse(data);
    } catch {
      return res.status(500).json({ error: 'English source file is malformed' });
    }

    const prompt = `You are translating a mobile app's UI text from English into ${languageName}.

Here is the English source as a JSON object with exactly ${Object.keys(englishSource).length} keys:
${JSON.stringify(englishSource, null, 2)}

Translate every single value into ${languageName}, written in its native script.
Your output JSON must contain ALL ${Object.keys(englishSource).length} keys, no fewer.
Return ONLY a valid JSON object with the exact same keys as the source — nothing omitted, nothing added.
Do not add any explanation, markdown formatting, or code fences — return raw JSON only.`;

    try {
      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.3,
          max_tokens: 2048,
        }),
      });

      if (!response.ok) {
        const errBody = await response.text();
        console.error('Groq API error:', errBody);
        return res.status(502).json({ error: 'AI provider returned an error' });
      }

      const result = await response.json();
      const rawText = result.choices?.[0]?.message?.content;
      // console.log('--- RAW AI RESPONSE ---');
      // console.log(rawText);
      // console.log('--- END RAW RESPONSE ---');

      if (!rawText) {
        return res.status(502).json({ error: 'AI provider returned an empty response' });
      }

      // Strip accidental code fences, just in case the model adds them anyway
      const cleaned = rawText.replace(/```json\s*|```\s*/g, '').trim();

      let draft;
      try {
        draft = JSON.parse(cleaned);
      } catch {
        console.error('Could not parse AI response as JSON:', cleaned);
        return res.status(502).json({ error: 'AI response was not valid JSON' });
      }

      // Validate the draft only contains expected keys — defense against
      // a malformed or hallucinated response structure
      const draftKeys = Object.keys(draft);
      const hasAllExpectedKeys = ALLOWED_KEYS.every((k) => draftKeys.includes(k));

      if (!hasAllExpectedKeys) {
        return res.status(502).json({
          error: 'AI draft is missing expected keys',
          received: draftKeys,
        });
      }

      res.json({ languageName, languageCode, draft });
    } catch (e) {
      console.error('AI generation failed:', e.message);
      res.status(500).json({ error: 'Failed to generate translation draft' });
    }
  });
});

// POST /admin/approve
// Body: { languageName, languageCode, draft, rtl }
router.post('/approve', adminAuth, (req, res) => {
  const { languageName, languageCode, draft, rtl } = req.body;

  if (!languageName || !languageCode || !draft) {
    return res.status(400).json({ error: 'languageName, languageCode, and draft are required' });
  }

  if (!/^[a-z]{2}$/.test(languageCode)) {
    return res.status(400).json({ error: 'languageCode must be a 2-letter ISO 639-1 code' });
  }

  // Re-validate the draft shape server-side too — never trust the client,
  // even though this is an authenticated admin request.
  const draftKeys = Object.keys(draft);
  const hasAllExpectedKeys = ALLOWED_KEYS.every((k) => draftKeys.includes(k));
  if (!hasAllExpectedKeys) {
    return res.status(400).json({ error: 'Draft is missing expected keys', received: draftKeys });
  }

  const localesDir = path.join(__dirname, '..', 'locales');
  const newLocalePath = path.join(localesDir, `${languageCode}.json`);
  const manifestPath = path.join(__dirname, '..', 'languages.json');

  // Refuse to silently overwrite an existing language file
  if (fs.existsSync(newLocalePath)) {
    return res.status(409).json({ error: `A locale file for "${languageCode}" already exists` });
  }

  // Write the new locale file
  fs.writeFile(newLocalePath, JSON.stringify(draft, null, 2), 'utf8', (writeErr) => {
    if (writeErr) {
      return res.status(500).json({ error: 'Failed to write locale file' });
    }

    // Update the manifest — read, append, write back
    fs.readFile(manifestPath, 'utf8', (readErr, manifestData) => {
      if (readErr) {
        return res.status(500).json({ error: 'Locale file saved, but could not read manifest to update it' });
      }

      let manifest;
      try {
        manifest = JSON.parse(manifestData);
      } catch {
        return res.status(500).json({ error: 'Locale file saved, but manifest is malformed' });
      }

      const alreadyListed = manifest.supported.some((l) => l.code === languageCode);
      if (alreadyListed) {
        return res.status(409).json({ error: 'Locale file saved, but this code is already listed in the manifest' });
      }

      manifest.supported.push({
        code: languageCode,
        name: languageName,
        rtl: Boolean(rtl),
        active: true,
      });
      manifest.updatedAt = new Date().toISOString();

      fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2), 'utf8', (manifestWriteErr) => {
        if (manifestWriteErr) {
          return res.status(500).json({ error: 'Locale file saved, but failed to update manifest' });
        }

        res.json({ success: true, languageCode, languageName });
      });
    });
  });
});

// GET /admin/languages — fetch full manifest for the admin panel
router.get('/languages', adminAuth, (req, res) => {
  const manifestPath = path.join(__dirname, '..', 'languages.json');
  fs.readFile(manifestPath, 'utf8', (err, data) => {
    if (err) return res.status(500).json({ error: 'Could not read manifest' });
    try {
      res.json(JSON.parse(data));
    } catch {
      res.status(500).json({ error: 'Manifest is malformed' });
    }
  });
});

// PATCH /admin/languages/:code/status — toggle active/inactive
router.patch('/languages/:code/status', adminAuth, (req, res) => {
  const { code } = req.params;
  const { active } = req.body;

  if (code === 'en') {
    return res.status(403).json({ error: 'English cannot be modified' });
  }

  if (typeof active !== 'boolean') {
    return res.status(400).json({ error: '"active" must be a boolean' });
  }

  const manifestPath = path.join(__dirname, '..', 'languages.json');

  fs.readFile(manifestPath, 'utf8', (err, data) => {
    if (err) return res.status(500).json({ error: 'Could not read manifest' });

    let manifest;
    try { manifest = JSON.parse(data); } catch {
      return res.status(500).json({ error: 'Manifest is malformed' });
    }

    const index = manifest.supported.findIndex((l) => l.code === code);
    if (index === -1) {
      return res.status(404).json({ error: `Language "${code}" not found in manifest` });
    }

    manifest.supported[index].active = active;
    manifest.updatedAt = new Date().toISOString();

    fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2), 'utf8', (writeErr) => {
      if (writeErr) return res.status(500).json({ error: 'Failed to update manifest' });
      res.json({ success: true, code, active });
    });
  });
});

// DELETE /admin/languages/:code — remove language from manifest and delete locale file
router.delete('/languages/:code', adminAuth, (req, res) => {
  const { code } = req.params;

  if (code === 'en') {
    return res.status(403).json({ error: 'English cannot be removed' });
  }

  const manifestPath = path.join(__dirname, '..', 'languages.json');
  const localePath = path.join(__dirname, '..', 'locales', `${code}.json`);

  fs.readFile(manifestPath, 'utf8', (err, data) => {
    if (err) return res.status(500).json({ error: 'Could not read manifest' });

    let manifest;
    try { manifest = JSON.parse(data); } catch {
      return res.status(500).json({ error: 'Manifest is malformed' });
    }

    const index = manifest.supported.findIndex((l) => l.code === code);
    if (index === -1) {
      return res.status(404).json({ error: `Language "${code}" not found in manifest` });
    }

    // Remove from manifest
    manifest.supported.splice(index, 1);
    manifest.updatedAt = new Date().toISOString();

    fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2), 'utf8', (writeErr) => {
      if (writeErr) return res.status(500).json({ error: 'Failed to update manifest' });

      // Delete the locale file — non-fatal if it doesn't exist
      fs.unlink(localePath, (unlinkErr) => {
        if (unlinkErr && unlinkErr.code !== 'ENOENT') {
          console.warn(`Could not delete locale file for "${code}":`, unlinkErr.message);
        }
        res.json({ success: true, code });
      });
    });
  });
});

module.exports = router;