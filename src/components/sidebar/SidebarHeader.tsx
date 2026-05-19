import { useUI } from '../../store/UIContext'

export function SidebarHeader() {
  const { setMobileSidebarOpen } = useUI()
  return (
    <div className="sidebar-header">
      <h1>Nexus AI</h1>
      <button className="icon-btn mobile-menu-btn" onClick={() => setMobileSidebarOpen(false)}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M18 6L6 18M6 6l12 12"/>
        </svg>
      </button>
    </div>
  )
}
