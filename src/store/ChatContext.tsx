import { createContext, useContext, useState, useEffect, useCallback, useRef, type ReactNode } from 'react'
import { nanoid } from 'nanoid'
import { storage } from '../lib/db'
import { streamChatCompletion, messagesToOpenAI, formatErrorMessage } from '../lib/api'
import { useApp } from './AppContext'
import type { Chat, Message } from '../types'

interface ChatContextType {
  chats: Chat[]
  activeChat: Chat | null
  streaming: boolean
  loading: boolean
  setActiveChat: (chat: Chat | null) => Promise<void>
  createChat: (profileId: string, title?: string) => Promise<Chat>
  updateChat: (id: string, data: Partial<Chat>) => Promise<void>
  deleteChat: (id: string) => Promise<void>
  sendMessage: (content: string, chat: Chat) => Promise<void>
  stopStreaming: () => void
  moveChatToFolder: (chatId: string, folderId: string | null) => Promise<void>
}

const ChatContext = createContext<ChatContextType | null>(null)

export function useChat() {
  const ctx = useContext(ChatContext)
  if (!ctx) throw new Error('useChat must be used within ChatProvider')
  return ctx
}

export function ChatProvider({ children }: { children: ReactNode }) {
  const { activeProfile, settings } = useApp()
  const [chats, setChats] = useState<Chat[]>([])
  const [activeChat, setActiveChatState] = useState<Chat | null>(null)
  const [streaming, setStreaming] = useState(false)
  const [loading, setLoading] = useState(false)

  const abortControllerRef = useRef<AbortController | null>(null)
  const chatsRef = useRef(chats)
  chatsRef.current = chats
  const activeChatRef = useRef(activeChat)
  activeChatRef.current = activeChat

  useEffect(() => {
    if (!activeProfile) {
      setChats([])
      setActiveChatState(null)
      return
    }
    setLoading(true)
    storage.getChats(activeProfile.id).then(chats => {
      const sorted = chats.sort((a, b) => b.updatedAt - a.updatedAt)
      setChats(sorted)
      setActiveChatState(prev => prev && sorted.find(c => c.id === prev.id) || null)
      setLoading(false)
    })
  }, [activeProfile])

  const setActiveChat = useCallback(async (chat: Chat | null) => {
    if (chat) {
      const fresh = await storage.getChat(chat.id)
      setActiveChatState(fresh || chat)
    } else {
      setActiveChatState(null)
    }
  }, [])

  const updateChat = useCallback(async (id: string, data: Partial<Chat>) => {
    const chat = chatsRef.current.find(c => c.id === id) || activeChatRef.current
    if (!chat) return
    const updated = { ...chat, ...data, updatedAt: Date.now() }
    await storage.saveChat(updated)
    setChats(prev => {
      const updatedChats = prev.map(c => c.id === id ? updated : c)
      return updatedChats.sort((a, b) => b.updatedAt - a.updatedAt)
    })
    setActiveChatState(prev => prev?.id === id ? updated : prev)
  }, [])

  const createChat = useCallback(async (profileId: string, title = 'New Chat') => {
    const now = Date.now()
    const chat: Chat = { id: nanoid(), profileId, title, messages: [], folderId: null, createdAt: now, updatedAt: now, pinned: false }
    await storage.saveChat(chat)
    setChats(prev => [chat, ...prev])
    setActiveChatState(chat)
    return chat
  }, [])

  const deleteChat = useCallback(async (id: string) => {
    await storage.deleteChat(id)
    setChats(prev => prev.filter(c => c.id !== id))
    setActiveChatState(prev => prev?.id === id ? null : prev)
  }, [])

  const stopStreaming = useCallback(() => {
    abortControllerRef.current?.abort()
    setStreaming(false)
  }, [])

  const sendMessage = useCallback(async (content: string, chat: Chat) => {
    if (!chat) return

    const currentProfile = activeProfileRef.current
    const currentSettings = settingsRef.current
    if (!currentProfile) return

    const userMsg: Message = { id: nanoid(), role: 'user', content, timestamp: Date.now() }
    const updatedMessages = [...chat.messages, userMsg]
    
    const title = chat.messages.length === 0 ? content.slice(0, 50) : chat.title
    await updateChat(chat.id, { messages: updatedMessages, title })

    const assistantMsg: Message = { id: nanoid(), role: 'assistant', content: '', timestamp: Date.now(), model: currentProfile.defaultModel }
    setStreaming(true)

    const abortController = new AbortController()
    abortControllerRef.current = abortController

    const systemMessages: Message[] = []
    if (currentProfile.systemPrompt) {
      systemMessages.push({ id: 'system', role: 'system', content: currentProfile.systemPrompt, timestamp: 0 })
    }
    const apiMessages = messagesToOpenAI([...systemMessages, ...updatedMessages])

    try {
      if (currentSettings.streamEnabled) {
        let fullContent = ''
        const startTime = Date.now()
        const generator = streamChatCompletion(
          currentProfile.apiUrl,
          currentProfile.apiKey,
          {
            model: currentProfile.defaultModel,
            messages: apiMessages,
            temperature: currentProfile.temperature,
            top_p: currentProfile.topP,
            max_tokens: currentProfile.maxTokens || undefined,
            stream: true,
            reasoning_effort: currentProfile.thinkingEnabled ? 'medium' : undefined
          },
          abortController.signal
        )
        let usage: { prompt_tokens: number; completion_tokens: number; total_tokens: number } | undefined
        
        const streamingMessages = [...updatedMessages, assistantMsg]
        
        while (true) {
          const { value, done } = await generator.next()
          if (done) { usage = value; break }
          fullContent += value
          streamingMessages[streamingMessages.length - 1] = { ...assistantMsg, content: fullContent }
          setActiveChatState(prev => prev ? { ...prev, messages: [...streamingMessages] } : null)
        }
        
        const duration = Date.now() - startTime
        const finalAssistant = {
          ...assistantMsg,
          content: fullContent,
          usage: usage ? {
            promptTokens: usage.prompt_tokens,
            completionTokens: usage.completion_tokens,
            totalTokens: usage.total_tokens,
            duration,
          } : undefined,
        }
        const finalMessages = [...updatedMessages, finalAssistant]
        await updateChat(chat.id, { messages: finalMessages })
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return
      const errorMsg: Message = { id: nanoid(), role: 'assistant', content: formatErrorMessage(err), timestamp: Date.now() }
      const finalMessages = [...updatedMessages, errorMsg]
      await updateChat(chat.id, { messages: finalMessages })
    } finally {
      setStreaming(false)
      abortControllerRef.current = null
    }
  }, [updateChat])

  const activeProfileRef = useRef(activeProfile)
  activeProfileRef.current = activeProfile
  const settingsRef = useRef(settings)
  settingsRef.current = settings

  const moveChatToFolder = useCallback(async (chatId: string, folderId: string | null) => {
    await updateChat(chatId, { folderId })
  }, [updateChat])

  return (
    <ChatContext.Provider value={{
      chats, activeChat, streaming, loading,
      setActiveChat, createChat, updateChat, deleteChat,
      sendMessage, stopStreaming, moveChatToFolder
    }}>
      {children}
    </ChatContext.Provider>
  )
}
