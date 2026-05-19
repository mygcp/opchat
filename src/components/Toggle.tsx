interface ToggleProps {
  checked: boolean
  onChange: () => void
}

export function Toggle({ checked, onChange }: ToggleProps) {
  return (
    <button
      style={{
        width: '44px', height: '24px', borderRadius: '12px',
        background: checked ? 'var(--text-primary)' : 'var(--bg-tertiary)',
        border: '1px solid var(--border-primary)',
        position: 'relative', cursor: 'pointer'
      }}
      onClick={onChange}
    >
      <div style={{
        width: '18px', height: '18px', borderRadius: '50%',
        background: checked ? 'var(--text-inverse)' : 'var(--text-tertiary)',
        position: 'absolute', top: '2px',
        left: checked ? '22px' : '2px',
        transition: 'left 0.2s ease'
      }} />
    </button>
  )
}
