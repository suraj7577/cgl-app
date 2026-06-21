import Constants from 'expo-constants';

// --- Base URL resolution -------------------------------------------------
// In Expo dev, your phone can't reach "localhost" (that's the phone itself).
// We derive your computer's LAN IP from the Metro bundler host so the device
// can reach the backend on port 4000. For production, hardcode API_URL.
function devHost() {
  const hostUri =
    Constants.expoConfig?.hostUri ||
    Constants.manifest2?.extra?.expogo?.developer?.host ||
    Constants.manifest?.debuggerHost;
  if (hostUri) return hostUri.split(':')[0];
  return 'localhost';
}

// Set this to your deployed API for production builds.
export const API_URL = __DEV__ ? `http://${devHost()}:4000` : 'https://your-api.example.com';

let authToken = null;
export function setToken(t) { authToken = t; }

async function request(path, { method = 'GET', body, auth = true } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (auth && authToken) headers.Authorization = `Bearer ${authToken}`;
  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (e) {
    throw { network: true, message: `Cannot reach the server at ${API_URL}. Is the backend running?` };
  }
  let data = null;
  try { data = await res.json(); } catch (_) {}
  if (!res.ok) {
    throw { status: res.status, ...(data || {}), message: (data && (data.message || data.error)) || `Request failed (${res.status})` };
  }
  return data;
}

export const api = {
  signup: (name, email, password) => request('/auth/signup', { method: 'POST', auth: false, body: { name, email, password } }),
  login: (email, password) => request('/auth/login', { method: 'POST', auth: false, body: { email, password } }),
  google: (idToken) => request('/auth/google', { method: 'POST', auth: false, body: { idToken } }),
  me: () => request('/auth/me'),

  summary: () => request('/stats/summary'),
  listPapers: () => request('/exam/papers'),
  getExam: (paperId) => request(`/exam/${paperId}`),
  listPyq: () => request('/exam/pyq'),
  getPyq: (id) => request(`/exam/pyq/${id}`),
  submitExam: (paperId, payload) => request(`/exam/${paperId}/submit`, { method: 'POST', body: payload }),
  attempt: (id) => request(`/exam/attempt/${id}`),
  predictRank: (tier, score) => request(`/rank/predict?tier=${tier}&score=${score}`),
  cumulativeRank: (tier) => request(`/rank/cumulative?tier=${tier}`),
  resetRank: (keep) => request('/rank/reset', { method: 'POST', body: { keep } }),
  attemptsList: () => request('/stats/attempts'),
  cumulativeRank: (tier) => request(`/rank/cumulative?tier=${tier}`),
  resetRank: () => request('/rank/reset', { method: 'POST' }),

  stats: () => request('/stats'),
  resetStats: (keep) => request('/stats/reset', { method: 'POST', body: { keep } }),
  subscribe: (planId) => request('/stats/subscribe', { method: 'POST', body: { planId } }),
};
