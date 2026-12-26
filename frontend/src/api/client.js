// api/client.js
// One helper that talks to the backend. Every page uses this instead of writing its own fetch code.
// It adds the login token automatically and turns errors into readable messages.

const TOKEN_KEY = 'novynth_token';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

// Example: api('/employees', { method: 'POST', body: { firstName: 'Asha' } })
export async function api(path, { method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`/api${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  let json = {};
  try {
    json = await res.json();
  } catch {
    // Not every response is JSON
  }

  if (!res.ok) {
    let message = json.message || `Request failed (${res.status})`;
    // Zod validation errors come back field by field; show the first message for each field
    const fieldErrors = json.errors?.fieldErrors;
    if (fieldErrors) {
      const details = Object.entries(fieldErrors)
        .filter(([, msgs]) => msgs && msgs.length)
        .map(([field, msgs]) => `${field}: ${msgs[0]}`);
      if (details.length) message = details.join(' · ');
    }
    const err = new Error(message);
    err.data = json.data; // used by the CSV import to show row-by-row failures
    throw err;
  }
  return json;
}

// Downloads a file (like the CSV export) using the login token
export async function downloadFile(path, filename) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`/api${path}`, { headers });
  if (!res.ok) throw new Error('Download failed. Please try again.');

  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
