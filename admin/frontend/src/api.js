const PUB_BASE = 'http://localhost:3000';
const BASE_URL = 'http://localhost:3000/admin';

export async function login(username, password) {
  const res = await fetch(`${BASE_URL}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'Login failed');
  }
  return res.json();
}

export async function getMe(token) {
  const res = await fetch(`${BASE_URL}/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error('Session expired');
  return res.json();
}

export async function getEnglishSource(token) {
  const res = await fetch(`${BASE_URL}/source/en`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error('Could not load source text');
  return res.json();
}

export async function generateDraft(token, languageName, languageCode) {
  const res = await fetch(`${BASE_URL}/generate-draft`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ languageName, languageCode }),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'Failed to generate draft');
  }
  return res.json();
}

export async function approveDraft(token, { languageName, languageCode, draft, rtl }) {
  const res = await fetch(`${BASE_URL}/approve`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ languageName, languageCode, draft, rtl }),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'Failed to approve draft');
  }
  return res.json();
}

export async function getAdminLanguages(token) {
  const res = await fetch(`${BASE_URL}/languages`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error('Could not load languages');
  return res.json();
}

export async function setLanguageStatus(token, code, active) {
  const res = await fetch(`${BASE_URL}/languages/${code}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ active }),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'Failed to update status');
  }
  return res.json();
}

export async function deleteLanguage(token, code) {
  const res = await fetch(`${BASE_URL}/languages/${code}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'Failed to delete language');
  }
  return res.json();
}