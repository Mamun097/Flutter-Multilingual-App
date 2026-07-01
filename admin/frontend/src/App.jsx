import { useState, useEffect } from 'react';
import LoginForm from './components/LoginForm';
import AddLanguageForm from './components/AddLanguageForm';
import ReviewPanel from './components/ReviewPanel';
import { getMe, getEnglishSource, generateDraft, approveDraft } from './api';
import './App.css';

export default function App() {
  const [token, setToken] = useState(null);
  const [checkingSession, setCheckingSession] = useState(true);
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
    if (!stored) {
      setCheckingSession(false);
      return;
    }
    getMe(stored)
      .then(() => setToken(stored))
      .catch(() => localStorage.removeItem('admin_token'))
      .finally(() => setCheckingSession(false));
  }, []);

  useEffect(() => {
    if (token) {
      getEnglishSource(token).then(setEnglishSource).catch(console.error);
    }
  }, [token]);

  function handleLogout() {
    localStorage.removeItem('admin_token');
    setToken(null);
    resetDraftState();
  }

  function resetDraftState() {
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

  if (!token) {
    return (
      <div className="page center">
        <LoginForm onLoginSuccess={setToken} />
      </div>
    );
  }

  return (
    <div className="page">
      <header className="topbar">
        <h1>Multilingual Demo — Admin</h1>
        <button onClick={handleLogout}>Log out</button>
      </header>
      <main>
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
      </main>
    </div>
  );
}