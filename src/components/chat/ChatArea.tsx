import { ChatHeader } from './ChatHeader'
import { MessageList } from './MessageList'
import { ChatInput } from './ChatInput'

export function ChatArea() {
  return (
    <main className="main-content">
      <ChatHeader />
      <MessageList />
      <ChatInput />
    </main>
  )
}
