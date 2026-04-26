import React, { useRef, useEffect, useState } from 'react'

const SUGGESTIONS = [
  'What are the symptoms of diabetes?',
  'How can I prevent heart disease?',
  'How much exercise do I need per week?',
  'What are the signs of depression?',
  'How do I perform CPR?',
  'What foods are good for health?',
]

function MetricBar({ label, value, color }) {
  const pct = Math.round((value || 0) * 100)
  return (
    <div style={{ marginBottom: 7 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 3 }}>
        <span style={{ color: '#8b949e' }}>{label}</span>
        <span style={{ color, fontWeight: 700 }}>{pct}%</span>
      </div>
      <div style={{ background: 'rgba(255,255,255,.06)', borderRadius: 3, height: 4, overflow: 'hidden' }}>
        <div style={{ width: `${pct}%`, height: '100%', borderRadius: 3, background: color, transition: 'width 1s ease' }} />
      </div>
    </div>
  )
}

function UserBubble({ text }) {
  return (
    <div className="fade-up" style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 24 }}>
      <div style={{
        maxWidth: '70%', background: '#1f6feb', color: '#fff',
        borderRadius: '18px 18px 4px 18px', padding: '12px 16px',
        fontSize: 14, lineHeight: 1.65,
      }}>{text}</div>
    </div>
  )
}

function BotBubble({ msg }) {
  const [expanded, setExpanded] = useState(false)
  const res = msg.result
  const isStreaming = msg.streaming

  const confColor = res
    ? res.confidence >= 0.75 ? '#3fb950' : res.confidence >= 0.5 ? '#d29922' : '#f85149'
    : '#8b949e'

  // Extract breakdown from pipeline steps
  const evalStep = res?.pipeline_steps?.find(s => s.step?.includes('evaluation'))
  const breakdown = evalStep?.data?.breakdown || null

  const ragMetrics = breakdown ? [
    { label: 'BLEU Score',       value: breakdown.bleu_score,       color: '#2f81f7', tip: 'N-gram overlap with context' },
    { label: 'ROUGE-1',          value: breakdown.rouge_1,          color: '#3fb950', tip: 'Unigram word overlap' },
    { label: 'ROUGE-L',          value: breakdown.rouge_l,          color: '#3fb950', tip: 'Longest Common Subsequence' },
    { label: 'BERTScore',        value: breakdown.bertscore,        color: '#a371f7', tip: 'Contextual semantic similarity' },
    { label: 'FactScore',        value: breakdown.factscore,        color: '#d29922', tip: 'Factual grounding in docs' },
    { label: 'Faithfulness',     value: breakdown.faithfulness,     color: '#f0883e', tip: 'Answer grounded in retrieved context' },
    { label: 'Answer Relevance', value: breakdown.answer_relevance, color: '#58a6ff', tip: 'Addresses the query' },
  ] : []

  return (
    <div className="fade-up" style={{ display: 'flex', gap: 12, marginBottom: 24, alignItems: 'flex-start' }}>
      <div style={{
        width: 34, height: 34, borderRadius: '50%', flexShrink: 0,
        background: 'linear-gradient(135deg,#2f81f7,#a371f7)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 16, border: '2px solid #21262d', marginTop: 2,
      }}>🤖</div>

      <div style={{ flex: 1, minWidth: 0 }}>
        {/* Answer */}
        <div style={{
          background: '#161b22', border: '1px solid #30363d',
          borderRadius: '4px 18px 18px 18px', padding: '14px 16px',
          fontSize: 14, lineHeight: 1.7, color: '#e6edf3',
          whiteSpace: 'pre-wrap', wordBreak: 'break-word',
        }}>
          {msg.content}
          {isStreaming && (
            <span style={{
              display: 'inline-block', width: 8, height: 15, background: '#2f81f7',
              marginLeft: 3, verticalAlign: 'text-bottom', borderRadius: 1,
              animation: 'blink .7s step-end infinite',
            }} />
          )}
        </div>

        {/* Meta row */}
        {res && !isStreaming && (
          <div style={{ marginTop: 8, display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', paddingLeft: 2 }}>
            <span style={{
              display: 'inline-flex', alignItems: 'center', gap: 4,
              padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 600,
              background: res.confidence >= 0.75 ? 'rgba(63,185,80,.12)' : 'rgba(210,153,34,.12)',
              border: `1px solid ${confColor}40`, color: confColor,
            }}>
              {res.confidence >= 0.75 ? '✓' : '⚠'} Conf: {res.confidence.toFixed(3)}
            </span>
            <span style={{ fontSize: 11, color: '#8b949e' }}>{res.model_used}</span>
            <span style={{ fontSize: 11, color: '#8b949e' }}>{res.total_duration_ms?.toFixed(0)}ms</span>
            {res.loops_taken > 0 && (
              <span style={{ fontSize: 11, color: '#d29922' }}>🔄 {res.loops_taken} loop{res.loops_taken > 1 ? 's' : ''}</span>
            )}
            {[...new Set(res.chunks_retrieved?.map(c => c.source) || [])].slice(0, 2).map(src => (
              <span key={src} style={{
                fontSize: 10, padding: '2px 7px', borderRadius: 4,
                background: 'rgba(163,113,247,.1)', border: '1px solid rgba(163,113,247,.25)', color: '#a371f7',
              }}>📂 {src}</span>
            ))}
            <button onClick={() => setExpanded(p => !p)} style={{
              background: 'none', border: 'none', color: '#8b949e', cursor: 'pointer',
              fontSize: 11, padding: 0, fontFamily: 'Inter,sans-serif', marginLeft: 'auto',
            }}>
              {expanded ? '▲ Hide' : '▼ Details + Metrics'}
            </button>
          </div>
        )}

        {/* Expanded details */}
        {expanded && res && (
          <div className="fade-up" style={{
            marginTop: 8, background: '#0d1117', border: '1px solid #30363d',
            borderRadius: 10, overflow: 'hidden',
          }}>
            {/* RAG Metrics */}
            {ragMetrics.length > 0 && (
              <div style={{ padding: '12px 14px', borderBottom: '1px solid #30363d' }}>
                <div style={{ fontSize: 10, fontWeight: 600, color: '#8b949e', textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: 10 }}>
                  📊 RAG Evaluation Metrics
                </div>
                {ragMetrics.map(m => (
                  <MetricBar key={m.label} label={m.label} value={m.value} color={m.color} />
                ))}
              </div>
            )}

            {/* Chunks */}
            {res.chunks_retrieved?.length > 0 && (
              <div style={{ padding: '12px 14px', borderBottom: '1px solid #30363d' }}>
                <div style={{ fontSize: 10, fontWeight: 600, color: '#8b949e', textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: 8 }}>
                  Retrieved Chunks ({res.chunks_retrieved.length})
                </div>
                {res.chunks_retrieved.map((c, i) => (
                  <div key={i} style={{ display: 'flex', gap: 10, padding: '7px 0', borderBottom: i < res.chunks_retrieved.length - 1 ? '1px solid #21262d' : 'none' }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ color: '#8b949e', lineHeight: 1.5, fontSize: 11 }}>{c.content.slice(0, 130)}…</div>
                      <div style={{ color: '#484f58', fontSize: 10, marginTop: 2 }}>📂 {c.source}</div>
                    </div>
                    <span style={{ color: '#2f81f7', fontWeight: 700, flexShrink: 0, fontSize: 11 }}>{c.score.toFixed(3)}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Pipeline steps */}
            {res.pipeline_steps?.length > 0 && (
              <div style={{ padding: '12px 14px' }}>
                <div style={{ fontSize: 10, fontWeight: 600, color: '#8b949e', textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: 8 }}>
                  Pipeline Steps
                </div>
                {res.pipeline_steps.map((step, i) => (
                  <div key={i} style={{ display: 'flex', gap: 8, padding: '3px 0', fontSize: 11, color: '#8b949e' }}>
                    <span>{step.status === 'done' || step.status === 'pass' ? '✅' : step.status === 'retry' ? '🔄' : '⚡'}</span>
                    <span style={{ flex: 1 }}>{step.message}</span>
                    {step.duration_ms && <span style={{ color: '#484f58', flexShrink: 0 }}>{step.duration_ms.toFixed(0)}ms</span>}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

function ErrorBubble({ text }) {
  return (
    <div className="fade-up" style={{ display: 'flex', gap: 12, marginBottom: 24, alignItems: 'flex-start' }}>
      <div style={{ width: 34, height: 34, borderRadius: '50%', background: 'rgba(248,81,73,.15)', border: '2px solid rgba(248,81,73,.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, flexShrink: 0 }}>⚠️</div>
      <div style={{ flex: 1, background: 'rgba(248,81,73,.08)', border: '1px solid rgba(248,81,73,.3)', borderRadius: '4px 18px 18px 18px', padding: '12px 16px', fontSize: 13, color: '#f85149', lineHeight: 1.65 }}>
        {text}
      </div>
    </div>
  )
}

function TypingDots() {
  return (
    <div style={{ display: 'flex', gap: 12, marginBottom: 24, alignItems: 'flex-start' }}>
      <div style={{ width: 34, height: 34, borderRadius: '50%', background: 'linear-gradient(135deg,#2f81f7,#a371f7)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, flexShrink: 0 }}>🤖</div>
      <div style={{ background: '#161b22', border: '1px solid #30363d', borderRadius: '4px 18px 18px 18px', padding: '14px 20px', display: 'flex', gap: 5, alignItems: 'center' }}>
        {[0, 1, 2].map(i => (
          <div key={i} style={{ width: 7, height: 7, borderRadius: '50%', background: '#2f81f7', animation: 'pulse 1.4s ease infinite', animationDelay: `${i * 0.2}s` }} />
        ))}
      </div>
    </div>
  )
}

export default function ChatArea({ messages, loading, onSend, status }) {
  const [input, setInput] = useState('')
  const bottomRef = useRef(null)
  const textRef   = useRef(null)

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages, loading])

  const send = () => {
    const t = input.trim()
    if (!t || loading || status !== 'online') return
    onSend(t)
    setInput('')
    if (textRef.current) textRef.current.style.height = 'auto'
  }

  const onKey   = (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }
  const onInput = (e) => {
    setInput(e.target.value)
    e.target.style.height = 'auto'
    e.target.style.height = Math.min(e.target.scrollHeight, 150) + 'px'
  }

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>

      {/* Top bar */}
      <div style={{ padding: '14px 24px', borderBottom: '1px solid #30363d', display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0, background: '#0d1117' }}>
        <div style={{ width: 38, height: 38, borderRadius: 10, background: 'linear-gradient(135deg,#2f81f7,#a371f7)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>🏥</div>
        <div>
          <div style={{ fontWeight: 600, fontSize: 15, color: '#e6edf3' }}>Adaptive RAG Health Assistant</div>
          <div style={{ fontSize: 11, display: 'flex', alignItems: 'center', gap: 5, marginTop: 1 }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', display: 'inline-block', background: status === 'online' ? '#3fb950' : '#f85149', animation: status === 'online' ? 'pulse 2s infinite' : 'none' }} />
            <span style={{ color: status === 'online' ? '#3fb950' : '#f85149' }}>
              {status === 'online' ? 'Online · Groq Llama 3.3 · MongoDB Atlas' : 'Backend Offline — run: py -3.11 -m uvicorn main:app --reload --port 8000'}
            </span>
          </div>
        </div>
        <div style={{ marginLeft: 'auto', fontSize: 11, color: '#8b949e' }}>{messages.filter(m => m.role === 'user').length} messages</div>
      </div>

      {/* Messages */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '28px 24px 16px' }}>
        {messages.length === 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: 28, paddingBottom: 60 }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 52, marginBottom: 14 }}>🏥</div>
              <div style={{ fontSize: 22, fontWeight: 700, color: '#e6edf3', marginBottom: 8 }}>Health RAG Assistant</div>
              <div style={{ fontSize: 13, color: '#8b949e', maxWidth: 420, lineHeight: 1.7 }}>
                Ask any health question. I'll retrieve relevant knowledge from the database,
                generate a grounded answer, and show <strong style={{ color: '#e6edf3' }}>BLEU, ROUGE, BERTScore & FactScore</strong> metrics.
              </div>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center', maxWidth: 580 }}>
              {SUGGESTIONS.map((s, i) => (
                <button key={i} onClick={() => onSend(s)} style={{
                  padding: '10px 16px', borderRadius: 20, border: '1px solid #30363d',
                  background: '#161b22', color: '#8b949e', fontFamily: 'Inter,sans-serif',
                  fontSize: 12, cursor: 'pointer', transition: 'all .15s',
                }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = '#2f81f7'; e.currentTarget.style.color = '#2f81f7' }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = '#30363d'; e.currentTarget.style.color = '#8b949e' }}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg, i) => {
          if (msg.role === 'user')  return <UserBubble key={i} text={msg.content} />
          if (msg.role === 'error') return <ErrorBubble key={i} text={msg.content} />
          return <BotBubble key={i} msg={msg} />
        })}

        {loading && <TypingDots />}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div style={{ padding: '12px 24px 20px', background: '#0d1117', flexShrink: 0 }}>
        <div style={{
          display: 'flex', alignItems: 'flex-end', gap: 10, background: '#161b22',
          border: `1px solid ${input ? '#2f81f7' : '#30363d'}`, borderRadius: 14,
          padding: '10px 12px 10px 16px',
          boxShadow: input ? '0 0 0 3px rgba(47,129,247,.1)' : 'none',
          transition: 'all .2s',
        }}>
          <textarea ref={textRef} value={input} onChange={onInput} onKeyDown={onKey}
            disabled={loading || status !== 'online'}
            placeholder={status !== 'online' ? 'Waiting for backend…' : loading ? 'Thinking…' : 'Ask a health question… (Enter to send)'}
            rows={1}
            style={{ flex: 1, background: 'transparent', border: 'none', outline: 'none', color: '#e6edf3', fontFamily: 'Inter,sans-serif', fontSize: 14, lineHeight: 1.6, resize: 'none', maxHeight: 150, opacity: (loading || status !== 'online') ? 0.5 : 1 }}
          />
          <button onClick={send} disabled={!input.trim() || loading || status !== 'online'}
            style={{
              width: 38, height: 38, borderRadius: 10, border: 'none', flexShrink: 0,
              background: (input.trim() && !loading && status === 'online') ? '#2f81f7' : '#21262d',
              cursor: (input.trim() && !loading && status === 'online') ? 'pointer' : 'not-allowed',
              display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all .15s', fontSize: 18,
            }}
            onMouseEnter={e => { if (input.trim() && !loading) e.currentTarget.style.background = '#1f6feb' }}
            onMouseLeave={e => { if (input.trim() && !loading) e.currentTarget.style.background = '#2f81f7' }}>
            {loading
              ? <div style={{ width: 16, height: 16, border: '2px solid rgba(255,255,255,.2)', borderTopColor: '#2f81f7', borderRadius: '50%', animation: 'spin .8s linear infinite' }} />
              : <span style={{ color: input.trim() ? '#fff' : '#484f58' }}>↑</span>
            }
          </button>
        </div>
        <div style={{ textAlign: 'center', fontSize: 10, color: '#484f58', marginTop: 8 }}>
          Enter to send · Shift+Enter for new line · Click ▼ Details + Metrics on any answer
        </div>
      </div>
    </div>
  )
}
