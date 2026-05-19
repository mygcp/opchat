import { useEffect, useRef, useState, useMemo, useCallback } from 'react'
import { useApp } from '../../store/AppContext'
import { useChat } from '../../store/ChatContext'
import { Message } from './Message'
import suggestions from '../../data/suggestions.json'

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export function MessageList() {
  const { activeProfile } = useApp()
  const { activeChat, streaming, createChat, sendMessage } = useChat()
  const bottomRef = useRef<HTMLDivElement>(null)
  const prevLengthRef = useRef(activeChat?.messages.length ?? 0)
  const [sending, setSending] = useState(false)
  const [pendingText, setPendingText] = useState('')

  useEffect(() => {
    const len = activeChat?.messages.length ?? 0
    if (len !== prevLengthRef.current || (streaming && prevLengthRef.current === 0)) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
    prevLengthRef.current = len
  }, [activeChat?.messages.length, streaming])

  const handleSuggestion = useCallback(async (text: string) => {
    if (sending || !activeProfile) return
    setPendingText(text)
    setSending(true)
    try {
      let chat = activeChat
      if (!chat) chat = await createChat(activeProfile.id)
      if (chat) await sendMessage(text, chat)
    } finally {
      setSending(false)
      setPendingText('')
    }
  }, [sending, activeProfile, activeChat, createChat, sendMessage])

  const visible = useMemo(() => shuffle(suggestions).slice(0, 4), [])

  const hasAssistantContent = activeChat?.messages.some(m => m.role === 'assistant' && m.content.length > 0)
  const showTyping = (sending || streaming) && !hasAssistantContent

  if (sending || (activeChat && activeChat.messages.length > 0)) {
    return (
      <div className="chat-messages">
        {activeChat?.messages.map(msg => <Message key={msg.id} message={msg} />)}
        {sending && (activeChat?.messages.length ?? 0) === 0 && (
          <div className="message user fade-in">
            <div className="message-avatar">U</div>
            <div className="message-content"><div style={{ whiteSpace: 'pre-wrap' }}>{pendingText}</div></div>
          </div>
        )}
        {showTyping && (
          <div className="message assistant fade-in">
            <div className="message-avatar">AI</div>
            <div className="message-content"><div className="typing-indicator"><span /><span /><span /></div></div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>
    )
  }

  return (
    <div className="empty-state">
      <h2>What can I help with?</h2>
      <p>Start a conversation with your AI assistant</p>
      <div className="welcome-suggestions">
        {visible.map((s, i) => (
          <div
            key={i}
            className="suggestion-card"
            onClick={() => handleSuggestion(s.text)}
            style={{ cursor: sending ? 'default' : 'pointer' }}
          >
            <h3>{s.title}</h3>
            <p>{s.text}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
