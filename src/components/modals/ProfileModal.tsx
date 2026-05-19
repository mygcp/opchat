import { useState } from 'react'
import { useApp } from '../../store/AppContext'
import { validateConnection, formatErrorMessage } from '../../lib/api'
import { ModelSearch } from '../ModelSearch'
import type { Profile } from '../../types'

function modelDisplayName(modelId: string): string {
  return modelId.replace(/^@[^/]+\//, '')
}

interface ProfileModalProps { onClose: () => void }

export function ProfileModal({ onClose }: ProfileModalProps) {
  const { profiles, activeProfile, createProfile, updateProfile, deleteProfile } = useApp()
  const [editing, setEditing] = useState<Profile | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState({ name: '', apiUrl: '', apiKey: '', defaultModel: '', systemPrompt: '', temperature: 0.7, topP: 1, maxTokens: 0, thinkingEnabled: false })
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState<{ ok: boolean; msg: string; models?: string[] } | null>(null)
  const [showKey, setShowKey] = useState(false)

  const resetForm = () => { setFormData({ name: '', apiUrl: '', apiKey: '', defaultModel: '', systemPrompt: '', temperature: 0.7, topP: 1, maxTokens: 0, thinkingEnabled: false }); setEditing(null); setTestResult(null); setShowKey(false) }

  const handleEdit = (profile: Profile) => {
    setEditing(profile)
    setFormData({ name: profile.name, apiUrl: profile.apiUrl, apiKey: profile.apiKey, defaultModel: profile.defaultModel, systemPrompt: profile.systemPrompt, temperature: profile.temperature, topP: profile.topP, maxTokens: profile.maxTokens, thinkingEnabled: profile.thinkingEnabled ?? false })
    setShowForm(true)
    setShowKey(false)
  }

  const handleNew = () => { resetForm(); setShowForm(true) }

  const handleSave = async () => {
    if (!formData.name || !formData.apiUrl) return
    if (editing) await updateProfile(editing.id, formData)
    else await createProfile(formData)
    resetForm()
    setShowForm(false)
  }

  const handleDelete = async (id: string) => {
    if (profiles.length <= 1) return
    await deleteProfile(id)
    if (editing?.id === id) { resetForm(); setShowForm(false) }
  }

  const testConnection = async () => {
    if (!formData.apiUrl || !formData.apiKey) return
    setTesting(true); setTestResult(null)
    try {
      const result = await validateConnection(formData.apiUrl, formData.apiKey)
      if (result.ok) {
        const msg = result.models
          ? `Connected — ${result.models.length} model${result.models.length > 1 ? 's' : ''} available`
          : (result.error || 'Connected')
        setTestResult({ ok: true, msg, models: result.models })
      } else {
        setTestResult({ ok: false, msg: formatErrorMessage(new Error(result.error || 'Connection failed')) })
      }
    } catch (err) { setTestResult({ ok: false, msg: formatErrorMessage(err) }) }
    setTesting(false)
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Profiles</h2>
          <button className="modal-close" onClick={onClose}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"/></svg></button>
        </div>
        <div className="modal-body">
          {!showForm ? (
            <>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '16px' }}>
                {profiles.map(p => (
                  <div key={p.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)', border: activeProfile?.id === p.id ? '1px solid var(--border-focus)' : '1px solid transparent' }}>
                    <div>
                      <div style={{ fontSize: '14px', fontWeight: 500 }}>{p.name}</div>
                      <div style={{ fontSize: '12px', color: 'var(--text-tertiary)' }}>{p.defaultModel ? modelDisplayName(p.defaultModel) : 'No model set'}</div>
                    </div>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      <button className="btn btn-ghost btn-sm" onClick={() => handleEdit(p)}>Edit</button>
                      {profiles.length > 1 && <button className="btn btn-ghost btn-sm" style={{ color: 'var(--error)' }} onClick={() => handleDelete(p.id)}>Delete</button>}
                    </div>
                  </div>
                ))}
              </div>
              <button className="btn btn-primary" style={{ width: '100%' }} onClick={handleNew}>Add Profile</button>
            </>
          ) : (
            <>
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} placeholder="My API Profile" />
              </div>
              <div className="form-group">
                <label className="form-label">API URL</label>
                <input className="form-input" value={formData.apiUrl} onChange={(e) => setFormData({ ...formData, apiUrl: e.target.value })} placeholder="https://api.cloudflare.com/client/v4/accounts/xxx/ai/v1" />
              </div>
              <div className="form-group">
                <label className="form-label">API Key</label>
                <div style={{ position: 'relative' }}>
                  <input className="form-input" type={showKey ? 'text' : 'password'} value={formData.apiKey} onChange={(e) => setFormData({ ...formData, apiKey: e.target.value })} placeholder="cfut_xxx or sk-xxx" style={{ paddingRight: '40px' }} />
                  <button
                    type="button"
                    style={{ position: 'absolute', right: '8px', top: '50%', transform: 'translateY(-50%)', padding: '4px', color: 'var(--text-tertiary)', display: 'flex', alignItems: 'center' }}
                    onClick={() => setShowKey(!showKey)}
                    tabIndex={-1}
                  >
                    {showKey ? (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                    ) : (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                    )}
                  </button>
                </div>
              </div>
              <div className="form-group" style={{ marginBottom: '8px' }}>
                <button className="btn btn-secondary btn-sm" onClick={testConnection} disabled={testing} style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                  {testing ? (
                    <><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ animation: 'spin 1s linear infinite' }}><path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/></svg>
                    Verifying...</>
                  ) : (
                    <>Verify Connection</>
                  )}
                </button>
                {testResult && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '8px', padding: '8px 10px', borderRadius: 'var(--radius-md)', fontSize: '12px', background: testResult.ok ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)', border: testResult.ok ? '1px solid rgba(34,197,94,0.3)' : '1px solid rgba(239,68,68,0.3)' }}>
                    {testResult.ok ? (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2.5"><path d="M20 6L9 17l-5-5"/></svg>
                    ) : (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2.5"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
                    )}
                    <span style={{ color: testResult.ok ? '#22c55e' : '#ef4444' }}>{testResult.msg}</span>
                  </div>
                )}
              </div>
              <div className="form-group">
                <label className="form-label">Model</label>
                <ModelSearch
                  key={editing?.id ?? 'new'}
                  value={formData.defaultModel}
                  onChange={(v) => setFormData({ ...formData, defaultModel: v })}
                  apiUrl={formData.apiUrl}
                  apiKey={formData.apiKey}
                  models={testResult?.models?.map(id => ({ id }))}
                  placeholder="@cf/meta/llama-3.1-8b-instruct"
                />
              </div>
              <div className="form-group">
                <label className="form-label">System Prompt</label>
                <textarea className="form-textarea" value={formData.systemPrompt} onChange={(e) => setFormData({ ...formData, systemPrompt: e.target.value })} placeholder="You are a helpful assistant..." rows={3} />
              </div>
              <div className="form-group">
                <label className="form-label">Temperature: {formData.temperature}</label>
                <input type="range" className="form-range" min="0" max="2" step="0.1" value={formData.temperature} onChange={(e) => setFormData({ ...formData, temperature: parseFloat(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Top P: {formData.topP}</label>
                <input type="range" className="form-range" min="0" max="1" step="0.05" value={formData.topP} onChange={(e) => setFormData({ ...formData, topP: parseFloat(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Max Tokens (0 = unlimited)</label>
                <input className="form-input" type="number" min="0" value={formData.maxTokens} onChange={(e) => setFormData({ ...formData, maxTokens: parseInt(e.target.value) || 0 })} />
              </div>
              <div className="form-group">
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '13px', fontWeight: 500, color: 'var(--text-secondary)' }}>
                  <input type="checkbox" checked={formData.thinkingEnabled} onChange={(e) => setFormData({ ...formData, thinkingEnabled: e.target.checked })} style={{ accentColor: 'var(--text-primary)', width: '16px', height: '16px' }} />
                  Extended Thinking
                  <span style={{ fontSize: '11px', color: 'var(--text-tertiary)', fontWeight: 400 }}>(for reasoning models like o1, o3, Claude)</span>
                </label>
              </div>
              <div style={{ display: 'flex', gap: '8px', marginTop: '20px' }}>
                <button className="btn btn-primary" style={{ flex: 1 }} onClick={handleSave}>Save</button>
                <button className="btn btn-secondary" onClick={() => { resetForm(); setShowForm(false) }}>Cancel</button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
