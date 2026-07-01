import { useState, useEffect } from 'react';
import { humanizeKey } from '../utils';

export default function ReviewPanel({
  englishSource, pendingRequest, draft, draftLoading, draftError,
  onApprove, approving, approveError, approveSuccess,
}) {
  // Local editable copy of the draft — admin can correct AI output
  // here before approving. Re-synced whenever a fresh draft arrives.
  const [editedDraft, setEditedDraft] = useState({});

  useEffect(() => {
    if (draft) setEditedDraft(draft);
  }, [draft]);

  if (!pendingRequest) {
    return (
      <div className="card empty-state">
        <p>Submit a language above to see the side-by-side review here.</p>
      </div>
    );
  }

  const keys = englishSource ? Object.keys(englishSource) : [];

  if (approveSuccess) {
    return (
      <div className="card success-state">
        <h2>✓ {approveSuccess.languageName} added</h2>
        <p>
          <code>{approveSuccess.languageCode}.json</code> was saved and the manifest was updated.
          The Flutter app will pick this up on its next restart — no code change required.
        </p>
      </div>
    );
  }

  function handleFieldChange(key, value) {
    setEditedDraft((prev) => ({ ...prev, [key]: value }));
  }

  return (
    <div className="card">
      <h2>Review: {pendingRequest.languageName} ({pendingRequest.languageCode})</h2>
      <p className="hint-text">Edit any field below before approving — the AI draft is a starting point, not final.</p>

      {draftLoading && <p className="status-text">Generating draft...</p>}
      {draftError && <p className="error">Error: {draftError}</p>}
      {approveError && <p className="error">Approve failed: {approveError}</p>}

      {englishSource && (
        <table className="review-table">
          <thead>
            <tr>
              <th>Key</th>
              <th>English</th>
              <th>{pendingRequest.languageName} (editable)</th>
            </tr>
          </thead>
          <tbody>
            {keys.map((key) => (
              <tr key={key}>
                <td className="key-cell">{humanizeKey(key)}</td>
                <td className="en-cell">{englishSource[key]}</td>
                <td className="draft-cell">
                  {draftLoading ? (
                    '…'
                  ) : draft ? (
                    <input
                      type="text"
                      className="edit-input"
                      value={editedDraft[key] ?? ''}
                      onChange={(e) => handleFieldChange(key, e.target.value)}
                    />
                  ) : (
                    <span className="not-generated">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <div className="actions">
        <button
          disabled={!draft || approving}
          className="approve-btn"
          onClick={() => onApprove(editedDraft)}
        >
          {approving ? 'Saving...' : 'Approve & Publish'}
        </button>
      </div>
    </div>
  );
}