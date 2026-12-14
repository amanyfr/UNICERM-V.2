// Pembungkus fetch ke backend. Cookie sesi httpOnly dikirim otomatis.
export class ApiError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

export function guestToken() {
  try {
    let t = localStorage.getItem('unicerm_tamu');
    if (!t) { t = crypto.randomUUID(); localStorage.setItem('unicerm_tamu', t); }
    return t;
  } catch { return 'tamu-' + Math.random().toString(36).slice(2).padEnd(20, '0'); }
}

export async function api(path, { method = 'GET', body, form, query } = {}) {
  let url = '/api' + path;
  if (query) {
    const q = new URLSearchParams(Object.entries(query).filter(([, v]) => v !== undefined && v !== null && v !== ''));
    if ([...q].length) url += '?' + q;
  }
  const headers = { 'X-Guest-Token': guestToken() };
  let payload;
  if (form) payload = form;
  else if (body !== undefined) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body); }
  let res;
  try { res = await fetch(url, { method, headers, body: payload, credentials: 'same-origin' }); }
  catch { throw new ApiError(0, 'Tidak dapat terhubung ke server. Periksa koneksi internet.'); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    // Tanpa pesan dari server biasanya berarti server API tidak berjalan (proxy Vite gagal terhubung).
    const tanpaServer = !data.error && res.status >= 500;
    throw new ApiError(res.status, data.error || (tanpaServer ? 'Server UNICeRM tidak bisa dihubungi. Pastikan server (folder server, npm run dev) sudah berjalan.' : 'Terjadi kesalahan'));
  }
  return data;
}
api.get = (p, query) => api(p, { query });
api.post = (p, body) => api(p, { method: 'POST', body: body ?? {} });
api.patch = (p, body) => api(p, { method: 'PATCH', body });
api.put = (p, body) => api(p, { method: 'PUT', body });
api.del = (p) => api(p, { method: 'DELETE' });
