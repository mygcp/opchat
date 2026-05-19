import { useEffect } from 'react'
import { UIProvider, useUI } from './store/UIContext'
import { AppProvider, useApp } from './store/AppContext'
import { ChatProvider } from './store/ChatContext'
import { Sidebar } from './components/sidebar/Sidebar'
import { ChatArea } from './components/chat/ChatArea'
import { ProfileModal } from './components/modals/ProfileModal'
import { SettingsModal } from './components/modals/SettingsModal'
import { DebugModal } from './components/modals/DebugModal'

function AppContent() {
  const { settings } = useApp()
  const { showProfileModal, showSettingsModal, showDebugModal, setShowProfileModal, setShowSettingsModal, setShowDebugModal } = useUI()

  useEffect(() => {
    const root = document.documentElement
    const theme = settings.theme === 'system'
      ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
      : settings.theme
    root.setAttribute('data-theme', theme)
  }, [settings.theme])

  useEffect(() => {
    const sizes = { small: '13px', medium: '14px', large: '16px' }
    document.documentElement.style.fontSize = sizes[settings.fontSize]
  }, [settings.fontSize])

  return (
    <div className="app-layout">
      <Sidebar />
      <ChatArea />
      {showProfileModal && <ProfileModal onClose={() => setShowProfileModal(false)} />}
      {showSettingsModal && <SettingsModal onClose={() => setShowSettingsModal(false)} />}
      {showDebugModal && <DebugModal onClose={() => setShowDebugModal(false)} />}
    </div>
  )
}

export default function App() {
  return (
    <UIProvider>
      <AppProvider>
        <ChatProvider>
          <AppContent />
        </ChatProvider>
      </AppProvider>
    </UIProvider>
  )
}
