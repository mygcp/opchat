import { useState, useMemo } from 'react'
import { useApp } from '../../store/AppContext'
import { useChat } from '../../store/ChatContext'
import { ChatItem } from './ChatItem'
import { ConfirmModal } from '../ConfirmModal'

export function ChatList() {
  const { activeProfile } = useApp()
  const { chats, activeChat, setActiveChat, deleteChat, createChat } = useChat()
  const [searchQuery, setSearchQuery] = useState('')
  const [pendingDelete, setPendingDelete] = useState<string | null>(null)

  const filtered = useMemo(() => chats.filter(c => c.title.toLowerCase().includes(searchQuery.toLowerCase())), [chats, searchQuery])

  const handleNewChat = () => {
    if (activeProfile) createChat(activeProfile.id)
  }

  const handleConfirmDelete = async () => {
    if (pendingDelete) {
      await deleteChat(pendingDelete)
      setPendingDelete(null)
    }
  }

  return (
    <div className="sidebar-content">
      <div style={{ padding: '8px' }}>
        <button className="btn btn-primary" style={{ width: '100%' }} onClick={handleNewChat}>New Chat</button>
      </div>
      <div style={{ padding: '8px' }}>
        <input className="form-input" placeholder="Search chats..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} style={{ fontSize: '13px', padding: '8px 10px' }} />
      </div>
      <div className="chat-list">
        {filtered.map(chat => (
          <ChatItem key={chat.id} chat={chat} isActive={activeChat?.id === chat.id} onClick={() => setActiveChat(chat)} onDelete={() => setPendingDelete(chat.id)} />
        ))}
        {filtered.length === 0 && (
          <div style={{ padding: '24px 16px', textAlign: 'center', color: 'var(--text-tertiary)', fontSize: '13px' }}>
            {searchQuery ? 'No chats found' : 'No chats yet'}
          </div>
        )}
      </div>
      <ConfirmModal
        open={pendingDelete !== null}
        title="Delete chat?"
        message="This conversation will be permanently deleted."
        onConfirm={handleConfirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  )
}
