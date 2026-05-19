import { createContext, useContext, useReducer, useCallback, type ReactNode } from 'react'

interface UIState {
  sidebarOpen: boolean
  mobileSidebarOpen: boolean
  showProfileModal: boolean
  showSettingsModal: boolean
  showDebugModal: boolean
}

type UIAction =
  | { type: 'SET_SIDEBAR_OPEN'; payload: boolean }
  | { type: 'SET_MOBILE_SIDEBAR_OPEN'; payload: boolean }
  | { type: 'SET_SHOW_PROFILE_MODAL'; payload: boolean }
  | { type: 'SET_SHOW_SETTINGS_MODAL'; payload: boolean }
  | { type: 'SET_SHOW_DEBUG_MODAL'; payload: boolean }

interface UIContextType extends UIState {
  setSidebarOpen: (open: boolean) => void
  setMobileSidebarOpen: (open: boolean) => void
  setShowProfileModal: (open: boolean) => void
  setShowSettingsModal: (open: boolean) => void
  setShowDebugModal: (open: boolean) => void
}

const initialState: UIState = {
  sidebarOpen: true,
  mobileSidebarOpen: false,
  showProfileModal: false,
  showSettingsModal: false,
  showDebugModal: false
}

function uiReducer(state: UIState, action: UIAction): UIState {
  switch (action.type) {
    case 'SET_SIDEBAR_OPEN':
      return { ...state, sidebarOpen: action.payload }
    case 'SET_MOBILE_SIDEBAR_OPEN':
      return { ...state, mobileSidebarOpen: action.payload }
    case 'SET_SHOW_PROFILE_MODAL':
      return { ...state, showProfileModal: action.payload }
    case 'SET_SHOW_SETTINGS_MODAL':
      return { ...state, showSettingsModal: action.payload }
    case 'SET_SHOW_DEBUG_MODAL':
      return { ...state, showDebugModal: action.payload }
    default:
      return state
  }
}

const UIContext = createContext<UIContextType | null>(null)

export function useUI() {
  const ctx = useContext(UIContext)
  if (!ctx) throw new Error('useUI must be used within UIProvider')
  return ctx
}

export function UIProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(uiReducer, initialState)

  const setSidebarOpen = useCallback((open: boolean) => {
    dispatch({ type: 'SET_SIDEBAR_OPEN', payload: open })
  }, [])

  const setMobileSidebarOpen = useCallback((open: boolean) => {
    dispatch({ type: 'SET_MOBILE_SIDEBAR_OPEN', payload: open })
  }, [])

  const setShowProfileModal = useCallback((open: boolean) => {
    dispatch({ type: 'SET_SHOW_PROFILE_MODAL', payload: open })
  }, [])

  const setShowSettingsModal = useCallback((open: boolean) => {
    dispatch({ type: 'SET_SHOW_SETTINGS_MODAL', payload: open })
  }, [])

  const setShowDebugModal = useCallback((open: boolean) => {
    dispatch({ type: 'SET_SHOW_DEBUG_MODAL', payload: open })
  }, [])

  return (
    <UIContext.Provider value={{
      ...state,
      setSidebarOpen, setMobileSidebarOpen,
      setShowProfileModal, setShowSettingsModal, setShowDebugModal
    }}>
      {children}
    </UIContext.Provider>
  )
}
