import React, { useState, useEffect } from 'react'
import { api } from '../services/api'

const MODELS = [
  { value: 'groq',   label: 'Llama 3.3 70B — Groq (FREE)',      color: '#3fb950' },
  { value: 'openai', label: 'GPT-4o — OpenAI',                  color: '#2f81f7' },
  { value: 'gemini', label: 'Gemini 1.5 Flash — Google (FREE)', color: '#d29922' },
  { value: 'claude', label: 'Claude Sonnet — Anthropic',        color: '#a371f7' },
]

function MetricBar({ label, value, color, tooltip }) {
  const pct = Math.round((value || 0) * 100)
  return (
    <div style={{ marginBottom: 9 }} title={tooltip || label}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 4 }}>
        <span style={{ color: '#8b949e' }}>{label}</span>
        <span style={{ color, fontWeight: 700 }}>{pct}%</span>
      </div>
      <div style={{ background: '#21262d', borderRadius: 4, height: 5, overflow: 'hidden' }}>
        <div style={{
          width: `${pct}%`, height: '100%', borderRadius: 4,
          background: color, transition: 'width 1s ease',
        }} />
      </div>
    </div>
  )
}

export default function Sidebar({ config, onChange, status, lastResult }) {
  const [tab, setTab]               = useState('settings')
  const [metrics, setMetrics]       = useState(null)
  const [docs, setDocs]             = useState([])
  const [ingestText, setIngest]     = useState('')
  const [ingestSrc, setSrc]         = useState('health-knowledge')
  const [ingesting, setIng]         = useState(false)
  const [keys, setKeys]             = useState({})
  const [showIngest, setShowIngest] = useState(false)
  const [loadingMetrics, setLoadingMetrics] = useState(false)

  useEffect(() => {
    api.health().then(h => setKeys(h.models_available || {})).catch(() => {})
  }, [status])

  const loadMetrics = async () => {
    setLoadingMetrics(true)
    try { setMetrics(await api.metrics()) } catch {}
    setLoadingMetrics(false)
  }

  useEffect(() => {
    if (tab === 'metrics') loadMetrics()
    if (tab === 'docs')    api.listDocs().then(setDocs).catch(() => {})
  }, [tab])

  // Auto-refresh metrics when new result comes in
  useEffect(() => {
    if (lastResult && tab === 'metrics') loadMetrics()
  }, [lastResult])

  const handleIngest = async () => {
    if (!ingestText.trim()) return
    setIng(true)
    try {
      const r = await api.ingestDoc({ content: ingestText, source: ingestSrc })
      alert(`✅ Added ${r.chunks_created} chunks!`)
      setIngest('')
    } catch (e) { alert('Error: ' + e.message) }
    setIng(false)
  }

  const handleDelete = async (id) => {
    if (!confirm('Delete this document?')) return
    await api.deleteDocs(id).catch(() => {})
    setDocs(p => p.filter(d => d.id !== id))
  }

  // Get RAG metrics — prefer from lastResult (real-time), fallback to DB aggregates
  const getRagMetrics = () => {
    // Try from lastResult pipeline steps first
    const evalStep = lastResult?.pipeline_steps?.find(s => s.step?.includes('evaluation'))
    const bd = evalStep?.data?.breakdown

    if (bd && (bd.bleu_score > 0 || bd.rouge_1 > 0 || bd.bertscore > 0)) {
      return {
        bleu:         bd.bleu_score,
        rouge1:       bd.rouge_1,
        rougel:       bd.rouge_l,
        bertscore:    bd.bertscore,
        factscore:    bd.factscore,
        faithfulness: bd.faithfulness,
        relevance:    bd.answer_relevance,
        fromLive:     true,
      }
    }
    // Fallback to DB aggregates
    if (metrics && metrics.avg_bleu > 0) {
      return {
        bleu:         metrics.avg_bleu,
        rouge1:       metrics.avg_rouge1,
        rougel:       metrics.avg_rougel,
        bertscore:    metrics.avg_bertscore,
        factscore:    metrics.avg_factscore,
        faithfulness: metrics.avg_faithfulness,
        relevance:    metrics.avg_relevance,
        fromLive:     false,
      }
    }
    return null
  }

  const confColor = (v) => v >= 0.75 ? '#3fb950' : v >= 0.5 ? '#d29922' : '#f85149'

  const s = {
    input: {
      width: '100%', background: '#0d1117', border: '1px solid #30363d',
      borderRadius: 8, color: '#e6edf3', fontFamily: 'Inter, sans-serif',
      fontSize: 12, padding: '8px 10px', outline: 'none', marginBottom: 8,
    },
    select: {
      width: '100%', background: '#0d1117', border: '1px solid #30363d',
      borderRadius: 8, color: '#e6edf3', fontFamily: 'Inter, sans-serif',
      fontSize: 12, padding: '8px 10px', outline: 'none', cursor: 'pointer', marginBottom: 14,
    },
    label: {
      fontSize: 10, fontWeight: 600, color: '#8b949e',
      letterSpacing: '.06em', textTransform: 'uppercase', marginBottom: 8, display: 'block',
    },
    card: {
      background: '#0d1117', border: '1px solid #30363d',
      borderRadius: 8, padding: '10px 12px', marginBottom: 7,
    },
    tab: (active) => ({
      flex: 1, padding: '7px 4px', border: 'none', fontSize: 11, fontWeight: 500,
      cursor: 'pointer', borderRadius: '6px 6px 0 0',
      background: active ? '#161b22' : 'transparent',
      color: active ? '#e6edf3' : '#8b949e',
      fontFamily: 'Inter, sans-serif', transition: 'all .15s',
    }),
  }

  return (
    <div style={{ width: 270, background: '#161b22', borderRight: '1px solid #30363d', display: 'flex', flexDirection: 'column', height: '100vh', flexShrink: 0 }}>

      {/* Logo */}
      <div style={{ padding: '16px 16px 12px', borderBottom: '1px solid #30363d' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 34, height: 34, borderRadius: 8, background: 'linear-gradient(135deg,#2f81f7,#a371f7)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>⚡</div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 14, color: '#e6edf3' }}>Health RAG</div>
            <div style={{ fontSize: 11, marginTop: 2, display: 'flex', alignItems: 'center', gap: 5 }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: status === 'online' ? '#3fb950' : '#f85149', display: 'inline-block', boxShadow: status === 'online' ? '0 0 6px #3fb950' : 'none', animation: status === 'online' ? 'pulse 2s infinite' : 'none' }} />
              <span style={{ color: status === 'online' ? '#3fb950' : '#f85149', fontSize: 10 }}>
                {status === 'online' ? 'Backend Online' : status === 'checking' ? 'Connecting…' : 'Backend Offline'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', padding: '8px 10px 0', gap: 2, borderBottom: '1px solid #30363d', flexShrink: 0 }}>
        {[['settings', '⚙️ Settings'], ['metrics', '📊 Metrics'], ['docs', '📁 Docs']].map(([id, label]) => (
          <button key={id} style={s.tab(tab === id)} onClick={() => setTab(id)}>{label}</button>
        ))}
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '14px 14px' }}>

        {/* ── SETTINGS ── */}
        {tab === 'settings' && (
          <>
            <div style={{ marginBottom: 18 }}>
              <span style={s.label}>LLM Model</span>
              <select value={config.model} onChange={e => onChange('model', e.target.value)} style={s.select}>
                {MODELS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
              </select>

              <span style={s.label}>Retrieval Settings</span>
              {[
                { label: 'Top-K Chunks',            key: 'top_k',     min: 1,   max: 15,   step: 1,    color: '#2f81f7', fmt: v => v },
                { label: 'Confidence Threshold',    key: 'threshold', min: 0.4, max: 0.99, step: 0.01, color: '#d29922', fmt: v => v.toFixed(2) },
                { label: 'Max Retry Loops',         key: 'maxLoops',  min: 1,   max: 5,    step: 1,    color: '#a371f7', fmt: v => v },
              ].map(({ label, key, min, max, step, color, fmt }) => (
                <div key={key} style={{ marginBottom: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#8b949e', marginBottom: 5 }}>
                    <span>{label}</span>
                    <span style={{ color, fontWeight: 700 }}>{fmt(config[key])}</span>
                  </div>
                  <input type="range" min={min} max={max} step={step} value={config[key]}
                    onChange={e => onChange(key, step < 1 ? parseFloat(e.target.value) : parseInt(e.target.value))}
                    style={{ width: '100%', accentColor: color }} />
                </div>
              ))}
            </div>

            {/* API Keys */}
            <div style={{ marginBottom: 18 }}>
              <span style={s.label}>API Keys Status</span>
              <div style={s.card}>
                {MODELS.map(m => (
                  <div key={m.value} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, padding: '3px 0' }}>
                    <span style={{ color: '#8b949e' }}>{m.label.split(' — ')[0]}</span>
                    <span style={{ color: keys[m.value] ? '#3fb950' : '#484f58', fontWeight: 600 }}>
                      {keys[m.value] ? '✅ Ready' : '—'}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Ingest */}
            <div style={{ marginBottom: 18 }}>
              <button onClick={() => setShowIngest(p => !p)} style={{ width: '100%', display: 'flex', justifyContent: 'space-between', background: 'none', border: 'none', cursor: 'pointer', padding: 0, marginBottom: showIngest ? 8 : 0 }}>
                <span style={{ fontSize: 10, fontWeight: 600, color: '#8b949e', letterSpacing: '.06em', textTransform: 'uppercase' }}>Add to Knowledge Base</span>
                <span style={{ color: '#8b949e', fontSize: 12 }}>{showIngest ? '▲' : '▼'}</span>
              </button>
              {showIngest && (
                <div>
                  <textarea value={ingestText} onChange={e => setIngest(e.target.value)}
                    style={{ ...s.input, resize: 'vertical', minHeight: 70, lineHeight: 1.6 }}
                    placeholder="Paste health document text here…" />
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 6 }}>
                    <input value={ingestSrc} onChange={e => setSrc(e.target.value)} style={{ ...s.input, marginBottom: 0 }} placeholder="Source tag" />
                    <button onClick={handleIngest} disabled={ingesting || !ingestText.trim()}
                      style={{ padding: '8px 12px', background: '#2f81f7', border: 'none', borderRadius: 8, color: '#fff', fontFamily: 'Inter,sans-serif', fontWeight: 600, fontSize: 12, cursor: 'pointer', opacity: ingesting ? .5 : 1 }}>
                      {ingesting ? '…' : 'Add'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {/* ── METRICS ── */}
        {tab === 'metrics' && (
          <>
            {/* Refresh button */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <span style={{ fontSize: 10, fontWeight: 600, color: '#8b949e', letterSpacing: '.06em', textTransform: 'uppercase' }}>Dashboard</span>
              <button onClick={loadMetrics} style={{ padding: '4px 10px', background: 'transparent', border: '1px solid #30363d', borderRadius: 6, color: '#8b949e', fontSize: 10, cursor: 'pointer', fontFamily: 'Inter,sans-serif' }}>
                {loadingMetrics ? '…' : '↻ Refresh'}
              </button>
            </div>

            {/* Overall stats */}
            {[
              ['Total Queries',   metrics?.total_queries ?? 0,                                      '#2f81f7'],
              ['Avg Confidence',  metrics?.avg_confidence ? metrics.avg_confidence.toFixed(3) : '—', confColor(metrics?.avg_confidence)],
              ['Success Rate',    metrics?.success_rate   ? metrics.success_rate + '%'          : '—', '#3fb950'],
              ['Avg Latency',     metrics?.avg_latency_ms ? metrics.avg_latency_ms.toFixed(0) + 'ms' : '—', '#2f81f7'],
              ['Avg Loops',       metrics?.avg_loops      ? metrics.avg_loops.toFixed(1)        : '—', '#d29922'],
              ['KB Updates',      metrics?.total_updates  ?? 0,                                      '#a371f7'],
              ['Total Chunks',    metrics?.total_chunks   ?? 0,                                      '#e6edf3'],
            ].map(([label, val, color]) => (
              <div key={label} style={{ ...s.card, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 11, color: '#8b949e' }}>{label}</span>
                <span style={{ fontSize: 18, fontWeight: 700, color }}>{val}</span>
              </div>
            ))}

            {/* RAG Evaluation Metrics */}
            <div style={{ fontSize: 10, fontWeight: 600, color: '#8b949e', letterSpacing: '.06em', textTransform: 'uppercase', margin: '14px 0 10px' }}>
              RAG Evaluation Metrics
              {lastResult && <span style={{ color: '#3fb950', marginLeft: 6, fontSize: 9 }}>● LIVE</span>}
            </div>

            {(() => {
              const rm = getRagMetrics()
              if (!rm) return (
                <div style={{ color: '#484f58', fontSize: 11, textAlign: 'center', padding: '16px 0', background: '#0d1117', border: '1px solid #30363d', borderRadius: 8 }}>
                  Ask a question to see metrics
                </div>
              )
              return (
                <div style={{ background: '#0d1117', border: '1px solid #30363d', borderRadius: 8, padding: '12px 14px' }}>
                  {!rm.fromLive && <div style={{ fontSize: 9, color: '#484f58', marginBottom: 8 }}>Showing averages from query history</div>}
                  <MetricBar label="BLEU Score"       value={rm.bleu}         color="#2f81f7" tooltip="N-gram overlap between answer and retrieved context" />
                  <MetricBar label="ROUGE-1"          value={rm.rouge1}       color="#3fb950" tooltip="Unigram overlap — word-level similarity" />
                  <MetricBar label="ROUGE-L"          value={rm.rougel}       color="#3fb950" tooltip="Longest Common Subsequence similarity" />
                  <MetricBar label="BERTScore"        value={rm.bertscore}    color="#a371f7" tooltip="Contextual semantic similarity" />
                  <MetricBar label="FactScore"        value={rm.factscore}    color="#d29922" tooltip="Factual grounding in retrieved documents" />
                  <MetricBar label="Faithfulness"     value={rm.faithfulness} color="#f0883e" tooltip="How grounded answer is in context" />
                  <MetricBar label="Answer Relevance" value={rm.relevance}    color="#58a6ff" tooltip="Does the answer address the query" />
                </div>
              )
            })()}

            {/* Confidence history chart */}
            {metrics?.confidence_history?.length > 1 && (
              <div style={{ ...s.card, marginTop: 10 }}>
                <div style={{ fontSize: 10, color: '#8b949e', marginBottom: 8 }}>Confidence History</div>
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: 3, height: 40 }}>
                  {metrics.confidence_history.map((v, i) => (
                    <div key={i} title={v.toFixed(3)} style={{
                      flex: 1, borderRadius: 2, minHeight: 3,
                      background: v >= .75 ? '#3fb950' : v >= .5 ? '#d29922' : '#f85149',
                      height: `${v * 100}%`, transition: 'height .4s',
                    }} />
                  ))}
                </div>
              </div>
            )}

            {/* Model usage */}
            {metrics?.model_usage && Object.keys(metrics.model_usage).length > 0 && (
              <div style={{ ...s.card, marginTop: 6 }}>
                <div style={{ fontSize: 10, color: '#8b949e', marginBottom: 8 }}>Model Usage</div>
                {Object.entries(metrics.model_usage).map(([k, v]) => (
                  <div key={k} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 4 }}>
                    <span style={{ color: '#8b949e' }}>{k}</span>
                    <span style={{ color: '#2f81f7', fontWeight: 600 }}>{v} queries</span>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* ── DOCS ── */}
        {tab === 'docs' && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <span style={{ fontSize: 11, color: '#8b949e' }}>Knowledge Base</span>
              <button onClick={() => api.listDocs().then(setDocs).catch(() => {})}
                style={{ padding: '4px 10px', background: 'transparent', border: '1px solid #30363d', borderRadius: 6, color: '#8b949e', fontSize: 11, cursor: 'pointer', fontFamily: 'Inter,sans-serif' }}>
                ↻ Refresh
              </button>
            </div>
            {docs.length === 0
              ? <div style={{ color: '#8b949e', fontSize: 12, textAlign: 'center', padding: 20, lineHeight: 1.6 }}>
                  No documents yet.<br />Run health_docs.py to add health documents.
                </div>
              : docs.map(d => (
                <div key={d.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', background: '#0d1117', border: '1px solid #30363d', borderRadius: 8, marginBottom: 6, fontSize: 11 }}>
                  <span>📄</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: '#e6edf3' }}>{d.title || d.source}</div>
                    <div style={{ color: '#8b949e', fontSize: 10, marginTop: 1 }}>{d.chunk_count} chunks · {d.source}</div>
                  </div>
                  <button onClick={() => handleDelete(d.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#484f58', fontSize: 15, padding: 2 }}
                    onMouseEnter={e => e.currentTarget.style.color = '#f85149'}
                    onMouseLeave={e => e.currentTarget.style.color = '#484f58'}>×</button>
                </div>
              ))
            }
          </>
        )}
      </div>
    </div>
  )
}
