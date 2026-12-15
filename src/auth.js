(function (global) {
  'use strict';

  const LOCAL_USERS_KEY = 'careerpath_ai_local_users_v1';
  const LOCAL_SESSION_KEY = 'careerpath_ai_local_session_v1';

  function isServerMode() {
    return global.location.protocol === 'http:' || global.location.protocol === 'https:';
  }

  async function sha256Hex(text) {
    if (global.crypto && global.crypto.subtle) {
      const data = new TextEncoder().encode(text);
      const buf = await global.crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(buf))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
    // Non-secure-context fallback
    let hash = 0;
    for (let i = 0; i < text.length; i++) {
      hash = (hash << 5) - hash + text.charCodeAt(i);
      hash |= 0;
    }
    return String(hash);
  }

  function loadLocalUsers() {
    try {
      return JSON.parse(localStorage.getItem(LOCAL_USERS_KEY) || '[]');
    } catch (_) {
      return [];
    }
  }

  function saveLocalUsers(users) {
    localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(users));
  }

  async function ensureLocalDemoUser() {
    const users = loadLocalUsers();
    if (users.some((u) => u.email === 'aarav@careerpath.edu')) return;
    const salt = 'demo_salt_v1';
    const passwordHash = await sha256Hex(`${salt}:Demo@1234`);
    users.push({
      id: 'usr_demo_aarav',
      name: 'Aarav Sharma',
      email: 'aarav@careerpath.edu',
      salt,
      passwordHash
    });
    saveLocalUsers(users);
  }

  async function apiRequest(url, options = {}) {
    const res = await fetch(url, {
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `Request failed (${res.status})`);
    }
    return data;
  }

  async function getCurrentUser() {
    if (isServerMode()) {
      try {
        const res = await apiRequest('/api/auth/me', { method: 'GET' });
        return res.user || null;
      } catch (_) {
        return null;
      }
    }
    await ensureLocalDemoUser();
    try {
      return JSON.parse(localStorage.getItem(LOCAL_SESSION_KEY) || 'null');
    } catch (_) {
      return null;
    }
  }

  async function register({ name, email, password }) {
    const cleanName = String(name || '').trim();
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (isServerMode()) {
      const res = await apiRequest('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name: cleanName, email: cleanEmail, password })
      });
      return res.user;
    }

    await ensureLocalDemoUser();
    const users = loadLocalUsers();
    if (!cleanName || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cleanEmail) || String(password || '').length < 6) {
      throw new Error('Enter a valid name, email address, and password (minimum 6 characters).');
    }
    if (users.some((u) => u.email === cleanEmail)) {
      throw new Error('An account with this email already exists.');
    }
    const salt = Math.random().toString(36).slice(2) + Date.now().toString(36);
    const passwordHash = await sha256Hex(`${salt}:${password}`);
    const user = { id: 'usr_' + Date.now(), name: cleanName, email: cleanEmail, salt, passwordHash };
    users.push(user);
    saveLocalUsers(users);
    const sessionUser = { id: user.id, name: user.name, email: user.email };
    localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(sessionUser));
    return sessionUser;
  }

  async function login({ email, password }) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (isServerMode()) {
      const res = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: cleanEmail, password })
      });
      return res.user;
    }

    await ensureLocalDemoUser();
    const users = loadLocalUsers();
    const user = users.find((u) => u.email === cleanEmail);
    if (!user) throw new Error('Invalid email or password.');
    const candidate = await sha256Hex(`${user.salt}:${password}`);
    if (candidate !== user.passwordHash) throw new Error('Invalid email or password.');
    const sessionUser = { id: user.id, name: user.name, email: user.email };
    localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(sessionUser));
    return sessionUser;
  }

  async function logout() {
    if (isServerMode()) {
      await apiRequest('/api/auth/logout', { method: 'POST' }).catch(() => {});
      return;
    }
    localStorage.removeItem(LOCAL_SESSION_KEY);
  }

  async function loadUserState(userId) {
    if (isServerMode()) {
      try {
        const res = await apiRequest('/api/profile', { method: 'GET' });
        return res.state || null;
      } catch (_) {
        return null;
      }
    }
    try {
      const raw = localStorage.getItem(`careerpath_ai_state_${userId}`);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  async function saveUserState(userId, stateObj) {
    if (isServerMode()) {
      await apiRequest('/api/profile', {
        method: 'PUT',
        body: JSON.stringify(stateObj)
      }).catch(() => {});
      return;
    }
    try {
      localStorage.setItem(`careerpath_ai_state_${userId}`, JSON.stringify(stateObj));
    } catch (_) {
      // Ignore storage quota errors
    }
  }

  global.CareerPath = global.CareerPath || {};
  global.CareerPath.Auth = {
    isServerMode,
    getCurrentUser,
    register,
    login,
    logout,
    loadUserState,
    saveUserState
  };
})(window);
