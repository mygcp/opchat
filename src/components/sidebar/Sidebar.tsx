import { SidebarHeader } from './SidebarHeader'
import { ProfileSelector } from './ProfileSelector'
import { ChatList } from './ChatList'
import { SidebarFooter } from './SidebarFooter'
import { useUI } from '../../store/UIContext'

export function Sidebar() {
  const { mobileSidebarOpen, setMobileSidebarOpen } = useUI()

  return (
    <>
      {mobileSidebarOpen && <div className="mobile-overlay" onClick={() => setMobileSidebarOpen(false)} />}
      <aside className={`sidebar ${mobileSidebarOpen ? 'mobile-open' : ''}`}>
        <SidebarHeader />
        <ProfileSelector />
        <ChatList />
        <SidebarFooter />
      </aside>
    </>
  )
}
