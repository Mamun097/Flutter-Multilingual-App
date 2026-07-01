import { useState } from 'react';

export default function AddLanguageForm({ onDraftRequested }) {
  const [languageName, setLanguageName] = useState('');
  const [languageCode, setLanguageCode] = useState('');
  const [isRtl, setIsRtl] = useState(false);

  function handleSubmit(e) {
    e.preventDefault();
    onDraftRequested({ languageName, languageCode, isRtl });
  }

  return (
    <div className="card">
      <h2>Add a new language</h2>
      <form onSubmit={handleSubmit} className="inline-form">
        <div>
          <label>Language name</label>
          <input placeholder="e.g. Swahili" value={languageName}
            onChange={(e) => setLanguageName(e.target.value)} required />
        </div>
        <div>
          <label>Language code (ISO 639-1)</label>
          <input placeholder="e.g. sw" value={languageCode}
            onChange={(e) => setLanguageCode(e.target.value.toLowerCase())}
            maxLength={2} required />
        </div>
        <div className="checkbox-field">
          <label>
            <input type="checkbox" checked={isRtl} onChange={(e) => setIsRtl(e.target.checked)} />
            Right-to-left script
          </label>
        </div>
        <button type="submit">Generate draft</button>
      </form>
    </div>
  );
}