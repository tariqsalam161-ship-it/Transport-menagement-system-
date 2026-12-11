const TMS = {
  esc(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  },

  async request(url, options = {}) {
    const res = await fetch(url, {
      ...options,
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
        ...(options.headers || {}),
      },
    });
    const body = await res.json().catch(() => ({ ok: false, error: 'Server error' }));
    if (res.status === 401 && !window.location.pathname.endsWith('login.html')) {
      window.location.href = 'login.html';
      throw new Error('Authentication required');
    }
    if (!res.ok || !body.ok) {
      throw new Error(body.error || 'Operation failed');
    }
    return body.data;
  },

  async logout() {
    await fetch('/api/logout', {
      method: 'POST',
      credentials: 'include',
      headers: { 'X-Requested-With': 'XMLHttpRequest' },
    });
    window.location.href = 'login.html';
  },

  showMessage(elId, msg, isError = false) {
    const el = document.getElementById(elId);
    if (!el) return;
    el.className = `alert ${isError ? 'alert-error' : 'alert-ok'}`;
    el.textContent = msg;
    el.style.display = 'block';
  },
};
