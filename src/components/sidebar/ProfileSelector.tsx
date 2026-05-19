import { useApp } from '../../store/AppContext'
import { useUI } from '../../store/UIContext'

export function ProfileSelector() {
  const { profiles, activeProfile, setActiveProfile } = useApp()
  const { setShowProfileModal } = useUI()

  return (
    <div className="profile-selector">
      <select
        value={activeProfile?.id || ''}
        onChange={(e) => {
          const profile = profiles.find(p => p.id === e.target.value)
          setActiveProfile(profile || null)
        }}
      >
        {profiles.map(p => (
          <option key={p.id} value={p.id}>{p.name}</option>
        ))}
      </select>
      <button className="btn btn-ghost btn-sm" style={{ width: '100%', marginTop: '8px' }} onClick={() => setShowProfileModal(true)}>
        Manage Profiles
      </button>
    </div>
  )
}
