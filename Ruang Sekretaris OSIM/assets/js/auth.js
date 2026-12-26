(function () {
  const C = window.RUANG_SEKRETARIS_CONFIG;
  async function request(action, payload = {}) {
    const response = await fetch(C.OSIM_API_URL, { method: 'POST', body: JSON.stringify({ action, ...payload }) });
    const raw = await response.text();
    let result;
    try { result = JSON.parse(raw); } catch (_) { throw new Error('Respons login Ruang OSIM tidak valid.'); }
    if (!response.ok || !result.ok) throw new Error(result.error || 'Autentikasi Ruang OSIM gagal.');
    return result.data;
  }
  function token() { return sessionStorage.getItem(C.SESSION_TOKEN_KEY) || ''; }
  function user() { try { return JSON.parse(sessionStorage.getItem(C.SESSION_USER_KEY) || 'null'); } catch (_) { return null; } }
  function set(session) {
    if (!session || !session.token) throw new Error('Sesi login tidak diterima.');
    sessionStorage.setItem(C.SESSION_TOKEN_KEY, session.token);
    sessionStorage.setItem(C.SESSION_USER_KEY, JSON.stringify(session.user || {}));
  }
  function setUser(value) { sessionStorage.setItem(C.SESSION_USER_KEY, JSON.stringify(value || {})); }
  function clear() { sessionStorage.removeItem(C.SESSION_TOKEN_KEY); sessionStorage.removeItem(C.SESSION_USER_KEY); }
  async function login(username, password) { const session = await request('login', { username, password }); set(session); return session; }
  async function validate() {
    const t = token(); if (!t) return null;
    const data = await request('me', { token: t });
    setUser(data.user);
    const role = String(data.user && data.user.role_id || '');
    if (!['secretary', 'super_admin'].includes(role)) throw new Error('Akun ini belum memiliki akses ke Ruang Sekretaris OSIM.');
    return { token: t, user: data.user, permissions: data.permissions || {} };
  }
  async function logout() { const t = token(); try { if (t) await request('logout', { token: t }); } finally { clear(); } }
  window.OSIM_AUTH = window.OSIM_AUTH || {};
  Object.assign(window.OSIM_AUTH, { token, user, set, setUser, clear, isLoggedIn: () => Boolean(token()), login, validate, logout });
  window.RUANG_SEKRETARIS_AUTH = window.OSIM_AUTH;
})();
