const API = import.meta.env.VITE_API_URL || '';

function getToken() {
  return localStorage.getItem('token');
}

export async function api(path, options = {}) {
  const token = getToken();
  const res = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options.headers,
    },
    credentials: 'include',
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || res.statusText);
  return data;
}

export const auth = {
  google: (token) => api('/auth/google', { method: 'POST', body: JSON.stringify({ token }) }),
  signup: (body) => api('/auth/signup', { method: 'POST', body: JSON.stringify(body) }),
  verifyOtp: (email, otp) => api('/auth/verify-otp', { method: 'POST', body: JSON.stringify({ email, otp }) }),
  login: (emailOrUsername, password) =>
    api('/auth/login', { method: 'POST', body: JSON.stringify({ emailOrUsername, password }) }),
};
export const user = {
  profile: () => api('/user/profile'),
};
export const bookmarks = {
  list: (params) => api('/bookmarks' + (params ? '?' + new URLSearchParams(params).toString() : '')),
  checkDuplicate: (title, url) => api(`/bookmarks/check-duplicate?title=${encodeURIComponent(title)}&url=${encodeURIComponent(url)}`),
  create: (body) => api('/bookmarks', { method: 'POST', body: JSON.stringify(body) }),
  update: (id, body) => api(`/bookmarks/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  pin: (id, pinned) => api(`/bookmarks/${id}/pin`, { method: 'PATCH', body: JSON.stringify({ pinned }) }),
  delete: (id) => api(`/bookmarks/${id}`, { method: 'DELETE' }),
  bulkDelete: (ids) => api('/bookmarks/bulk-delete', { method: 'POST', body: JSON.stringify({ ids }) }),
};

export const MAX_BOOKMARKS = 500;
