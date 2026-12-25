const defaultHost =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
    ? window.location.hostname
    : '127.0.0.1'
const API_BASE = import.meta.env.VITE_API_BASE || `http://${defaultHost}:8000`

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, options)
  if (!res.ok) {
    let message = `Request failed (${res.status})`
    try {
      const data = await res.json()
      message = data.detail || data.message || message
    } catch {
      // ignore parse errors
    }
    throw new Error(message)
  }
  return res.json()
}

export const api = {
  baseUrl: API_BASE,

  health: () => request('/api/health'),

  // Datasets
  listDatasets: () => request('/api/datasets'),
  getActiveDataset: (previewRows = 20) =>
    request(`/api/datasets/active?preview_rows=${previewRows}`),
  getDataset: (id, previewRows = 20) =>
    request(`/api/datasets/${encodeURIComponent(id)}?preview_rows=${previewRows}`),
  activateDataset: (id) =>
    request(`/api/datasets/${encodeURIComponent(id)}/activate`, { method: 'POST' }),
  getDistribution: (id, column, bins = 20) =>
    request(
      `/api/datasets/${encodeURIComponent(id)}/distribution?column=${encodeURIComponent(column)}&bins=${bins}`
    ),
  createSynthetic: (payload) =>
    request('/api/datasets/synthetic', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  uploadCsv: (file, targetColumn) => {
    const form = new FormData()
    form.append('file', file)
    if (targetColumn) form.append('target_column', targetColumn)
    return request('/api/datasets/upload', {
      method: 'POST',
      body: form,
    })
  },

  // Preprocessing
  applyPreprocessing: (payload) =>
    request('/api/preprocessing/apply', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  // Algorithms
  listAlgorithms: (category = 'all') =>
    request(`/api/algorithms${category && category !== 'all' ? `?category=${encodeURIComponent(category)}` : ''}`),
  runAlgorithm: (algoId, payload) =>
    request(`/api/algorithms/${encodeURIComponent(algoId)}/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  getPlaygroundTrace: (traceId, params = {}) =>
    request(`/api/algorithms/playground/${encodeURIComponent(traceId)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ params }),
    }),

  // Evaluation, Race & SQLite Experiments
  evaluateModel: (payload) =>
    request('/api/evaluate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  runRace: (payload) =>
    request('/api/race', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  listExperiments: (limit = 25) =>
    request(`/api/experiments?limit=${limit}`),
  deleteExperiment: (id) =>
    request(`/api/experiments/${id}`, { method: 'DELETE' }),
}
