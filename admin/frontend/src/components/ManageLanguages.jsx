import { useState, useEffect, useCallback } from 'react';
import { getAdminLanguages, setLanguageStatus, deleteLanguage } from '../api';

export default function ManageLanguages({ token }) {
  const [languages, setLanguages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(null); // holds lang object

  const loadLanguages = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getAdminLanguages(token);
      setLanguages(data.supported);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { loadLanguages(); }, [loadLanguages]);

  async function handleToggleStatus(lang) {
    setActionError('');
    try {
      await setLanguageStatus(token, lang.code, !lang.active);
      await loadLanguages();
    } catch (err) {
      setActionError(err.message);
    }
  }

  async function handleConfirmDelete() {
    if (!confirmDelete) return;
    setActionError('');
    try {
      await deleteLanguage(token, confirmDelete.code);
      setConfirmDelete(null);
      await loadLanguages();
    } catch (err) {
      setActionError(err.message);
      setConfirmDelete(null);
    }
  }

  if (loading) return <div className="card"><p className="status-text">Loading languages...</p></div>;
  if (error) return <div className="card"><p className="error">{error}</p></div>;

  return (
    <>
      {confirmDelete && (
        <div className="overlay">
          <div className="dialog">
            <h3>Remove {confirmDelete.name}?</h3>
            <p>
              This will permanently delete <code>{confirmDelete.code}.json</code> and remove the
              language from the manifest. The Flutter app will stop showing it on next restart.
              This action cannot be undone.
            </p>
            <div className="dialog-actions">
              <button className="cancel-btn" onClick={() => setConfirmDelete(null)}>Cancel</button>
              <button className="delete-btn" onClick={handleConfirmDelete}>Yes, remove it</button>
            </div>
          </div>
        </div>
      )}

      <div className="card">
        <h2>Manage Languages</h2>
        <p className="hint-text">English is protected and cannot be modified or removed.</p>

        {actionError && <p className="error" style={{ marginTop: 12 }}>{actionError}</p>}

        <table className="manage-table">
          <thead>
            <tr>
              <th>Language</th>
              <th>Code</th>
              <th>Script</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {languages.map((lang) => {
              const isProtected = lang.code === 'en';
              return (
                <tr key={lang.code}>
                  <td className="lang-name">{lang.name}</td>
                  <td><code>{lang.code}</code></td>
                  <td>{lang.rtl ? 'RTL' : 'LTR'}</td>
                  <td>
                    <span className={`status-badge ${lang.active ? 'active' : 'inactive'}`}>
                      {lang.active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td>
                    <div className="row-actions">
                      <button
                        className="toggle-btn"
                        disabled={isProtected}
                        onClick={() => handleToggleStatus(lang)}
                        title={isProtected ? 'English cannot be modified' : lang.active ? 'Deactivate' : 'Activate'}
                      >
                        {lang.active ? 'Deactivate' : 'Activate'}
                      </button>
                      <button
                        className="delete-btn-sm"
                        disabled={isProtected}
                        onClick={() => setConfirmDelete(lang)}
                        title={isProtected ? 'English cannot be removed' : 'Remove this language'}
                      >
                        Remove
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}