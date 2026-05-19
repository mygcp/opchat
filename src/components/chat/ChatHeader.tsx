import { useState, useRef, useEffect } from 'react'
import { useApp } from '../../store/AppContext'
import { useChat } from '../../store/ChatContext'
import { useUI } from '../../store/UIContext'

export function ChatHeader() {
  const { activeProfile } = useApp()
  const { activeChat, updateChat } = useChat()
  const { setMobileSidebarOpen } = useUI()
  const [editing, setEditing] = useState(false)
  const [editValue, setEditValue] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (editing) inputRef.current?.focus()
  }, [editing])

  const startEdit = () => {
    if (!activeChat) return
    setEditValue(activeChat.title)
    setEditing(true)
  }

  const saveEdit = () => {
    if (!activeChat) return
    const trimmed = editValue.trim()
    if (trimmed && trimmed !== activeChat.title) {
      updateChat(activeChat.id, { title: trimmed })
    }
    setEditing(false)
  }

  const cancelEdit = () => {
    setEditing(false)
  }

  return (
    <div className="chat-header">
      <button className="icon-btn mobile-menu-btn" onClick={() => setMobileSidebarOpen(true)}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M3 12h18M3 6h18M3 18h18"/>
        </svg>
      </button>
      {editing && activeChat ? (
        <input
          ref={inputRef}
          className="form-input"
          value={editValue}
          onChange={(e) => setEditValue(e.target.value)}
          onBlur={saveEdit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') saveEdit()
            if (e.key === 'Escape') cancelEdit()
          }}
          style={{ flex: 1, fontSize: '14px', padding: '4px 8px' }}
        />
      ) : (
        <div className="chat-header-title" onClick={startEdit} style={{ cursor: activeChat ? 'pointer' : 'default' }}>
          {activeChat?.title || 'New Chat'}
        </div>
      )}
      {activeProfile && <span className="badge">{activeProfile.defaultModel || 'No model'}</span>}
    </div>
  )
}
