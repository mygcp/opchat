import { useState, useRef, useEffect } from 'react'
import { useApp } from '../../store/AppContext'
import { useChat } from '../../store/ChatContext'

export function ChatInput() {
  const [input, setInput] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const { activeProfile, settings, updateProfile } = useApp()
  const { activeChat, sendMessage, streaming, createChat, stopStreaming } = useChat()

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 200) + 'px'
    }
  }, [input])

  const handleFocus = () => {
    setTimeout(() => {
      textareaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
    }, 300)
  }

  const handleSubmit = async () => {
    if (!input.trim() || streaming) return
    let targetChat = activeChat
    if (!targetChat && activeProfile) targetChat = await createChat(activeProfile.id)
    if (targetChat) {
      await sendMessage(input.trim(), targetChat)
      setInput('')
      if (textareaRef.current) textareaRef.current.style.height = 'auto'
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      if (settings.sendShortcut === 'ctrl-enter') {
        if (e.ctrlKey || e.metaKey) { e.preventDefault(); handleSubmit() }
      } else {
        if (!e.shiftKey) { e.preventDefault(); handleSubmit() }
      }
    }
  }

  if (!activeProfile) return <div className="chat-input-container"><div style={{ textAlign: 'center', color: 'var(--text-tertiary)', fontSize: '13px' }}>Create a profile to start chatting</div></div>

  return (
    <div className="chat-input-container">
      <div className="chat-input-wrapper">
        <div className="chat-input-box">
          <textarea ref={textareaRef} className="chat-input" value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={handleKeyDown} onFocus={handleFocus} placeholder="Type a message..." rows={1} />
          <div className="chat-input-actions">
            <button
              className={`thinking-btn ${activeProfile.thinkingEnabled ? 'active' : ''}`}
              onClick={() => updateProfile(activeProfile.id, { thinkingEnabled: !activeProfile.thinkingEnabled })}
              title="Enable extended thinking for reasoning models"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2a7 7 0 0 1 7 7c0 2.38-1.19 4.47-3 5.74V17a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2v-2.26C6.19 13.47 5 11.38 5 9a7 7 0 0 1 7-7z"/>
                <path d="M9 21h6"/>
                <path d="M10 17v4"/>
                <path d="M14 17v4"/>
              </svg>
              <span>Think</span>
            </button>
            <span className="chat-input-model">{activeProfile.defaultModel || 'No model selected'}</span>
            {streaming ? (
              <button className="stop-btn" onClick={stopStreaming}>Stop</button>
            ) : (
              <button className="send-btn" onClick={handleSubmit} disabled={!input.trim()}>Send</button>
            )}
          </div>
        </div>
        <div style={{ textAlign: 'center', marginTop: '8px', fontSize: '11px', color: 'var(--text-tertiary)' }}>
          {settings.sendShortcut === 'enter' ? 'Enter to send, Shift+Enter for new line' : 'Ctrl+Enter to send, Enter for new line'}
        </div>
      </div>
    </div>
  )
}
