import { useState } from 'react'
import { useApp } from '../../store/AppContext'
import { useChat } from '../../store/ChatContext'
import { useUI } from '../../store/UIContext'
import { Toggle } from '../Toggle'
import { ConfirmModal } from '../ConfirmModal'

interface SettingsModalProps { onClose: () => void }

export function SettingsModal({ onClose }: SettingsModalProps) {
  const { settings, updateSettings } = useApp()
  const { deleteChat, chats } = useChat()
  const { setShowDebugModal } = useUI()
  const [showClearConfirm, setShowClearConfirm] = useState(false)

  const clearAllChats = async () => {
    for (const chat of chats) await deleteChat(chat.id)
    setShowClearConfirm(false)
  }

  const exportChats = () => {
    const data = JSON.stringify(chats, null, 2)
    const blob = new Blob([data], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `nexus-chats-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Settings</h2>
          <button className="modal-close" onClick={onClose}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"/></svg></button>
        </div>
        <div className="modal-body">
          <div className="form-group">
            <label className="form-label">Theme</label>
            <select className="form-select" value={settings.theme} onChange={(e) => updateSettings({ theme: e.target.value as typeof settings.theme })}>
              <option value="dark">Dark</option>
              <option value="light">Light</option>
              <option value="system">System</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Font Size</label>
            <select className="form-select" value={settings.fontSize} onChange={(e) => updateSettings({ fontSize: e.target.value as typeof settings.fontSize })}>
              <option value="small">Small</option>
              <option value="medium">Medium</option>
              <option value="large">Large</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Send Message</label>
            <select className="form-select" value={settings.sendShortcut} onChange={(e) => updateSettings({ sendShortcut: e.target.value as typeof settings.sendShortcut })}>
              <option value="enter">Enter to send</option>
              <option value="ctrl-enter">Ctrl+Enter to send</option>
            </select>
          </div>
          <div className="form-group" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <label className="form-label" style={{ marginBottom: 0 }}>Stream responses</label>
            <Toggle checked={settings.streamEnabled} onChange={() => updateSettings({ streamEnabled: !settings.streamEnabled })} />
          </div>
          <div className="form-group" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <label className="form-label" style={{ marginBottom: 0 }}>Wrap code blocks</label>
            <Toggle checked={settings.codeWrap} onChange={() => updateSettings({ codeWrap: !settings.codeWrap })} />
          </div>
          <div style={{ borderTop: '1px solid var(--border-primary)', marginTop: '20px', paddingTop: '20px' }}>
            <div className="form-group">
              <label className="form-label">Debug</label>
              <button className="btn btn-secondary btn-sm" onClick={() => { onClose(); setShowDebugModal(true); }}>API Debug</button>
            </div>
            <div className="form-group">
              <label className="form-label">Data</label>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button className="btn btn-secondary btn-sm" onClick={exportChats}>Export Chats</button>
                <button className="btn btn-secondary btn-sm" style={{ color: 'var(--error)' }} onClick={() => setShowClearConfirm(true)}>Clear All Chats</button>
              </div>
            </div>
          </div>
        </div>
        <ConfirmModal
          open={showClearConfirm}
          title="Clear all chats?"
          message="All conversations will be permanently deleted. This cannot be undone."
          confirmLabel="Clear All"
          onConfirm={clearAllChats}
          onCancel={() => setShowClearConfirm(false)}
        />
      </div>
    </div>
  )
}
