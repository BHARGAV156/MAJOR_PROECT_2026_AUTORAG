import React, { useState, useEffect, useCallback } from 'react'
import Sidebar from './components/Sidebar'
import ChatArea from './components/ChatArea'
import { api } from './services/api'

const sleep = ms => new Promise(r => setTimeout(r, ms))

export default function App() {
  const [messages, setMessages] = useState([])
  const [loading, setLoading]   = useState(false)
  const [status, setStatus]     = useState('checking')
  const [config, setConfig]     = useState({
    model: 'groq', top_k: 5, threshold: 0.75, maxLoops: 3,
  })

  const updateConfig = (key, val) => setConfig(p => ({ ...p, [key]: val }))

  // Check backend health on load
  useEffect(() => {
    api.health()
      .then(() => setStatus('online'))
      .catch(() => setStatus('offline'))
  }, [])

  // Get last bot result for passing to Sidebar metrics
  const lastResult = messages.filter(m => m.result).slice(-1)[0]?.result || null

  const handleSend = useCallback(async (text) => {
    if (loading) return
    setLoading(true)

    // Add user message
    setMessages(prev => [...prev, { role: 'user', content: text }])

    // Add streaming placeholder
    const pid = Date.now()
    setMessages(prev => [...prev, { role: 'assistant', content: '', streaming: true, id: pid }])

    try {
      const res = await api.query({
        query:                text,
        top_k:                config.top_k,
        confidence_threshold: config.threshold,
        max_loops:            config.maxLoops,
        model:                config.model,
      })

      // Stream answer word by word
      const words = (res.answer || 'Sorry, I could not generate an answer.').split(' ')
      let built = ''
      for (let i = 0; i < words.length; i++) {
        await sleep(Math.max(10, 500 / words.length))
        built += (i === 0 ? '' : ' ') + words[i]
        setMessages(prev => prev.map(m => m.id === pid ? { ...m, content: built } : m))
      }

      // Finalize with result
      setMessages(prev => prev.map(m =>
        m.id === pid
          ? { role: 'assistant', content: res.answer, streaming: false, result: res }
          : m
      ))

    } catch (e) {
      setMessages(prev => prev
        .filter(m => m.id !== pid)
        .concat({ role: 'error', content: e.message })
      )
    }

    setLoading(false)
  }, [loading, config])

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
      <Sidebar
        config={config}
        onChange={updateConfig}
        status={status}
        lastResult={lastResult}
      />
      <ChatArea
        messages={messages}
        loading={loading}
        onSend={handleSend}
        status={status}
      />
    </div>
  )
}
