const BASE = 'http://localhost:8000'

async function req(path, opts = {}) {
  try {
    const res = await fetch(BASE + path, {
      headers: { 'Content-Type': 'application/json' },
      ...opts,
    })
    if (!res.ok) {
      let msg = `HTTP ${res.status}`
      try { const e = await res.json(); msg = e.detail || JSON.stringify(e) } catch {}
      throw new Error(msg)
    }
    return res.json()
  } catch (e) {
    if (e.message && (e.message.includes('fetch') || e.message.includes('Failed') || e.message.includes('NetworkError'))) {
      throw new Error('Cannot connect to backend. Make sure uvicorn is running on port 8000.')
    }
    throw e
  }
}

export const api = {
  health:      ()     => req('/api/health'),
  query:       (body) => req('/api/query',             { method: 'POST', body: JSON.stringify(body) }),
  metrics:     ()     => req('/api/dashboard/metrics'),
  listDocs:    ()     => req('/api/documents/list'),
  deleteDocs:  (id)   => req(`/api/documents/${id}`,   { method: 'DELETE' }),
  ingestDoc:   (body) => req('/api/documents/ingest',  { method: 'POST', body: JSON.stringify(body) }),
  docStats:    ()     => req('/api/documents/stats'),
}
