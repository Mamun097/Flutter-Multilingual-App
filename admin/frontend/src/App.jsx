import { useState, useEffect } from 'react';
import LoginForm from './components/LoginForm';
import AddLanguageForm from './components/AddLanguageForm';
import ReviewPanel from './components/ReviewPanel';
import ManageLanguages from './components/ManageLanguages';
import { getMe, getEnglishSource, generateDraft, approveDraft } from './api';
import './App.css';

const TABS = [
  { id: 'add', label: 'Add Language' },
  { id: 'manage', label: 'Manage Languages' },
];

export default function App() {
  const [token, setToken] = useState(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [activeTab, setActiveTab] = useState('add');
  const [englishSource, setEnglishSource] = useState(null);

  const [pendingRequest, setPendingRequest] = useState(null);
  const [draft, setDraft] = useState(null);
  const [draftLoading, setDraftLoading] = useState(false);
  const [draftError, setDraftError] = useState('');

  const [approving, setApproving] = useState(false);
  const [approveError, setApproveError] = useState('');
  const [approveSuccess, setApproveSuccess] = useState(null);

  useEffect(() => {
    const stored = localStorage.getItem('admin_token');
    if (!stored) { setCheckingSession(false); return; }
    getMe(stored)
      .then(() => setToken(stored))
      .catch(() => localStorage.removeItem('admin_token'))
      .finally(() => setCheckingSession(false));
  }, []);

  useEffect(() => {
    if (token) getEnglishSource(token).then(setEnglishSource).catch(console.error);
  }, [token]);

  function handleLogout() {
    localStorage.removeItem('admin_token');
    setToken(null);
    resetDraft();
  }

  function resetDraft() {
    setPendingRequest(null);
    setDraft(null);
    setDraftError('');
    setApproveError('');
    setApproveSuccess(null);
  }

  async function handleDraftRequested({ languageName, languageCode, isRtl }) {
    setPendingRequest({ languageName, languageCode, isRtl });
    setDraft(null);
    setDraftError('');
    setApproveError('');
    setApproveSuccess(null);
    setDraftLoading(true);
    try {
      const result = await generateDraft(token, languageName, languageCode);
      setDraft(result.draft);
    } catch (err) {
      setDraftError(err.message);
    } finally {
      setDraftLoading(false);
    }
  }

  async function handleApprove(finalDraft) {
    setApproving(true);
    setApproveError('');
    try {
      const result = await approveDraft(token, {
        languageName: pendingRequest.languageName,
        languageCode: pendingRequest.languageCode,
        draft: finalDraft,
        rtl: pendingRequest.isRtl,
      });
      setApproveSuccess(result);
    } catch (err) {
      setApproveError(err.message);
    } finally {
      setApproving(false);
    }
  }

  if (checkingSession) return null;
  if (!token) return (
    <div className="page center">
      <LoginForm onLoginSuccess={setToken} />
    </div>
  );

  return (
    <div className="page">
      <header className="topbar">
        <div className="topbar-left">
          <span className="topbar-logo">🌐</span>
          <h1>Multilingual Demo — Admin</h1>
        </div>
        <button onClick={handleLogout}>Log out</button>
      </header>

      <div className="tab-bar">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            className={`tab-btn ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => { setActiveTab(tab.id); if (tab.id === 'add') resetDraft(); }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <main>
        {activeTab === 'add' && (
          <>
            <AddLanguageForm onDraftRequested={handleDraftRequested} />
            <ReviewPanel
              englishSource={englishSource}
              pendingRequest={pendingRequest}
              draft={draft}
              draftLoading={draftLoading}
              draftError={draftError}
              onApprove={handleApprove}
              approving={approving}
              approveError={approveError}
              approveSuccess={approveSuccess}
            />
          </>
        )}
        {activeTab === 'manage' && <ManageLanguages token={token} />}
      </main>
    </div>
  );
}