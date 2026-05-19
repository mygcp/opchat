import { useState } from 'react'
import { useApp } from '../../store/AppContext'
import { chatCompletion, streamChatCompletion } from '../../lib/api'
import { Toggle } from '../Toggle'

interface DebugModalProps { onClose: () => void }

export function DebugModal({ onClose }: DebugModalProps) {
  const { activeProfile } = useApp()
  const [prompt, setPrompt] = useState('Say hello in one sentence')
  const [response, setResponse] = useState('')
  const [rawResponse, setRawResponse] = useState('')
  const [loading, setLoading] = useState(false)
  const [useStream, setUseStream] = useState(true)
  const [error, setError] = useState('')

  const runTest = async () => {
    if (!activeProfile) {
      setError('No profile selected')
      return
    }
    setLoading(true)
    setError('')
    setResponse('')
    setRawResponse('')

    const startTime = Date.now()

    try {
      if (useStream) {
        let full = ''
        const generator = streamChatCompletion(
          activeProfile.apiUrl,
          activeProfile.apiKey,
          {
            model: activeProfile.defaultModel,
            messages: [{ role: 'user', content: prompt }],
            max_tokens: 100,
            stream: true
          }
        )
        for await (const chunk of generator) {
          full += chunk
          setResponse(full)
        }
        setRawResponse(`Streaming completed in ${Date.now() - startTime}ms`)
      } else {
        const result = await chatCompletion(
          activeProfile.apiUrl,
          activeProfile.apiKey,
          {
            model: activeProfile.defaultModel,
            messages: [{ role: 'user', content: prompt }],
            max_tokens: 100,
            stream: false
          }
        )
        const content = result.choices[0]?.message?.content || '(no content)'
        setResponse(content)
        setRawResponse(JSON.stringify(result, null, 2))
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }

  const curlCommand = activeProfile ? `curl ${activeProfile.apiUrl.replace(/\/+$/, '')}/chat/completions \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer ${activeProfile.apiKey.slice(0, 8)}..." \\
  -d '{
    "model": "${activeProfile.defaultModel}",
    "messages": [{"role": "user", "content": "${prompt.slice(0, 50)}"}],
    "max_tokens": 100
  }'` : ''

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '560px' }}>
        <div className="modal-header">
          <h2>API Debug</h2>
          <button className="modal-close" onClick={onClose}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12"/>
            </svg>
          </button>
        </div>
        <div className="modal-body">
          {!activeProfile ? (
            <div style={{ color: 'var(--text-tertiary)', textAlign: 'center', padding: '24px' }}>
              Select a profile first to test API connection
            </div>
          ) : (
            <>
              <div style={{ marginBottom: '12px', padding: '8px 12px', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)', fontSize: '12px' }}>
                <div style={{ color: 'var(--text-tertiary)' }}>Profile: <span style={{ color: 'var(--text-primary)' }}>{activeProfile.name}</span></div>
                <div style={{ color: 'var(--text-tertiary)', wordBreak: 'break-all' }}>URL: {activeProfile.apiUrl}</div>
                <div style={{ color: 'var(--text-tertiary)' }}>Model: {activeProfile.defaultModel}</div>
              </div>

              <div className="form-group">
                <label className="form-label">Test Prompt</label>
                <textarea
                  className="form-textarea"
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  rows={2}
                  style={{ minHeight: '50px' }}
                />
              </div>

              <div className="form-group" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <label className="form-label" style={{ marginBottom: 0 }}>Stream response</label>
                <Toggle checked={useStream} onChange={() => setUseStream(!useStream)} />
              </div>

              <button className="btn btn-primary" style={{ width: '100%', marginBottom: '16px' }} onClick={runTest} disabled={loading}>
                {loading ? 'Testing...' : 'Run Test'}
              </button>

              {curlCommand && (
                <div className="form-group">
                  <label className="form-label">cURL Command</label>
                  <pre style={{ background: 'var(--bg-code)', border: '1px solid var(--border-primary)', borderRadius: 'var(--radius-md)', padding: '12px', fontSize: '11px', overflowX: 'auto', whiteSpace: 'pre-wrap', wordBreak: 'break-all', fontFamily: 'var(--font-mono)' }}>
                    {curlCommand}
                  </pre>
                </div>
              )}

              {error && (
                <div style={{ padding: '10px 12px', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)', borderRadius: 'var(--radius-md)', fontSize: '13px', color: 'var(--error)', marginBottom: '12px' }}>
                  {error}
                </div>
              )}

              {response && (
                <div className="form-group">
                  <label className="form-label">Response</label>
                  <div style={{ background: 'var(--bg-tertiary)', border: '1px solid var(--border-primary)', borderRadius: 'var(--radius-md)', padding: '12px', fontSize: '13px', whiteSpace: 'pre-wrap', maxHeight: '200px', overflowY: 'auto' }}>
                    {response}
                  </div>
                </div>
              )}

              {rawResponse && (
                <div className="form-group">
                  <label className="form-label">Raw Response</label>
                  <pre style={{ background: 'var(--bg-code)', border: '1px solid var(--border-primary)', borderRadius: 'var(--radius-md)', padding: '12px', fontSize: '11px', overflowX: 'auto', whiteSpace: 'pre-wrap', wordBreak: 'break-all', fontFamily: 'var(--font-mono)', maxHeight: '200px', overflowY: 'auto' }}>
                    {rawResponse}
                  </pre>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
