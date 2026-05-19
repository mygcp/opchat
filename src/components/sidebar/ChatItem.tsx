import { useState, useRef, useEffect } from 'react'
import { useChat } from '../../store/ChatContext'
import type { Chat } from '../../types'

interface ChatItemProps {
  chat: Chat
  isActive: boolean
  onClick: () => void
  onDelete: () => void
}

export function ChatItem({ chat, isActive, onClick, onDelete }: ChatItemProps) {
  const { updateChat } = useChat()
  const [editing, setEditing] = useState(false)
  const [editValue, setEditValue] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (editing) inputRef.current?.focus()
  }, [editing])

  const startEdit = (e: React.MouseEvent) => {
    e.stopPropagation()
    setEditValue(chat.title)
    setEditing(true)
  }

  const saveEdit = () => {
    const trimmed = editValue.trim()
    if (trimmed && trimmed !== chat.title) {
      updateChat(chat.id, { title: trimmed })
    }
    setEditing(false)
  }

  const cancelEdit = () => {
    setEditing(false)
  }

  const date = new Date(chat.updatedAt)
  const dateStr = date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })

  return (
    <div className={`chat-item ${isActive ? 'active' : ''}`} onClick={onClick}>
      {editing ? (
        <input
          ref={inputRef}
          className="form-input"
          value={editValue}
          onChange={(e) => setEditValue(e.target.value)}
          onBlur={saveEdit}
          onKeyDown={(e) => {
            e.stopPropagation()
            if (e.key === 'Enter') saveEdit()
            if (e.key === 'Escape') cancelEdit()
          }}
          onClick={(e) => e.stopPropagation()}
          style={{ flex: 1, fontSize: '13px', padding: '2px 6px', margin: '-2px 0' }}
        />
      ) : (
        <div className="chat-item-title" onDoubleClick={startEdit}>{chat.title}</div>
      )}
      <span className="chat-item-date">{dateStr}</span>
      <div className="chat-item-actions">
        <button onClick={startEdit} title="Rename">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
            <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
          </svg>
        </button>
        <button onClick={(e) => { e.stopPropagation(); onDelete() }} title="Delete">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2m3 0v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6h14"/>
          </svg>
        </button>
      </div>
    </div>
  )
}
