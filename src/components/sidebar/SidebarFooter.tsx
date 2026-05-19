import { useUI } from '../../store/UIContext'

export function SidebarFooter() {
  const { setShowSettingsModal } = useUI()

  return (
    <div className="sidebar-footer">
      <button className="btn btn-ghost btn-sm" style={{ flex: 1 }} onClick={() => setShowSettingsModal(true)}>Settings</button>
    </div>
  )
}
