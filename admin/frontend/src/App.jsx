import { useState, useEffect } from 'react';
import LoginForm from './components/LoginForm';
import AddLanguageForm from './components/AddLanguageForm';
import ReviewPanel from './components/ReviewPanel';
import { getMe, getEnglishSource } from './api';
import './App.css';

export default function App() {
  const [token, setToken] = useState(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [englishSource, setEnglishSource] = useState(null);
  const [pendingRequest, setPendingRequest] = useState(null);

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
    setPendingRequest(null);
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
        <AddLanguageForm onDraftRequested={setPendingRequest} />
        <ReviewPanel englishSource={englishSource} pendingRequest={pendingRequest} />
      </main>
    </div>
  );
}