export interface Profile {
  id: string
  name: string
  apiUrl: string
  apiKey: string
  defaultModel: string
  systemPrompt: string
  temperature: number
  topP: number
  maxTokens: number
  thinkingEnabled: boolean
  createdAt: number
  updatedAt: number
}

export interface MessageUsage {
  promptTokens: number
  completionTokens: number
  totalTokens: number
  duration?: number
}

export interface Message {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  timestamp: number
  model?: string
  usage?: MessageUsage
}

export interface Chat {
  id: string
  profileId: string
  title: string
  messages: Message[]
  folderId: string | null
  createdAt: number
  updatedAt: number
  pinned: boolean
}

export interface Folder {
  id: string
  name: string
  color: string
  order: number
  createdAt: number
}

export interface AppSettings {
  theme: 'dark' | 'light' | 'system'
  fontSize: 'small' | 'medium' | 'large'
  streamEnabled: boolean
  sendShortcut: 'enter' | 'ctrl-enter'
  codeWrap: boolean
}
