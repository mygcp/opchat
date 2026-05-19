import { useState, useRef, useEffect, useMemo } from 'react'
import { fetchModels } from '../lib/api'

interface ModelSearchProps {
  value: string
  onChange: (value: string) => void
  apiUrl: string
  apiKey: string
  models?: { id: string; name?: string }[]
  disabled?: boolean
  placeholder?: string
}

export function ModelSearch({ value, onChange, apiUrl, apiKey, models: externalModels, disabled, placeholder }: ModelSearchProps) {
  const [open, setOpen] = useState(false)
  const [internalModels, setInternalModels] = useState<{ id: string; name?: string }[]>([])
  const [loading, setLoading] = useState(false)
  const [highlighted, setHighlighted] = useState(-1)
  const [query, setQuery] = useState('')
  const containerRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const cacheRef = useRef({ url: '', key: '' })

  const models = externalModels ?? internalModels

  const filtered = useMemo(() => {
    if (!query) return models
    const q = query.toLowerCase()
    return models.filter(m => m.id.toLowerCase().includes(q) || (m.name ?? '').toLowerCase().includes(q))
  }, [models, query])

  useEffect(() => {
    if (externalModels) return
    if (!open || !apiUrl || !apiKey) return
    if (cacheRef.current.url === apiUrl && cacheRef.current.key === apiKey) return
    let cancelled = false
    setLoading(true)
    fetchModels(apiUrl, apiKey).then(result => {
      if (cancelled) return
      setInternalModels(result)
      cacheRef.current = { url: apiUrl, key: apiKey }
      setLoading(false)
    })
    return () => { cancelled = true }
  }, [open, apiUrl, apiKey, externalModels])

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  const openDropdown = () => {
    setOpen(true)
    setQuery('')
  }

  const selectModel = (modelId: string) => {
    onChange(modelId)
    setOpen(false)
    setQuery(modelId)
    setHighlighted(-1)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault()
        openDropdown()
        return
      }
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setHighlighted(i => Math.min(i + 1, filtered.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setHighlighted(i => Math.max(i - 1, 0))
    } else if (e.key === 'Enter' && highlighted >= 0) {
      e.preventDefault()
      selectModel(filtered[highlighted].id)
    } else if (e.key === 'Escape') {
      setOpen(false)
      setQuery(value)
      setHighlighted(-1)
    }
  }

  const canFetch = !!(apiUrl && apiKey)

  return (
    <div ref={containerRef} style={{ position: 'relative' }}>
      <input
        ref={inputRef}
        className="form-input"
        value={open ? query : value}
        onChange={(e) => { setQuery(e.target.value); onChange(e.target.value); setOpen(true) }}
        onFocus={openDropdown}
        onKeyDown={handleKeyDown}
        placeholder={placeholder || 'Type or select a model'}
        disabled={disabled}
        autoComplete="off"
      />
      {open && (
        <div style={{
          position: 'absolute',
          top: '100%',
          left: 0,
          right: 0,
          zIndex: 50,
          background: 'var(--bg-modal)',
          border: '1px solid var(--border-primary)',
          borderRadius: 'var(--radius-md)',
          boxShadow: 'var(--shadow-lg)',
          maxHeight: '220px',
          overflowY: 'auto',
          marginTop: '4px'
        }}>
          {!canFetch ? (
            <div style={{ padding: '12px', textAlign: 'center', color: 'var(--text-tertiary)', fontSize: '13px' }}>
              Enter API URL & Key above
            </div>
          ) : loading ? (
            <div style={{ padding: '12px', textAlign: 'center', color: 'var(--text-tertiary)', fontSize: '13px' }}>Loading models...</div>
          ) : filtered.length > 0 ? (
            filtered.map((m, i) => (
              <div
                key={m.id}
                onClick={() => selectModel(m.id)}
                onMouseEnter={() => setHighlighted(i)}
                style={{
                  padding: '10px 12px',
                  cursor: 'pointer',
                  fontSize: '13px',
                  background: i === highlighted ? 'var(--bg-hover)' : 'transparent',
                  color: 'var(--text-primary)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}
              >
                <span>{m.name || m.id}</span>
                {m.name && m.name !== m.id && (
                  <span style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginLeft: '8px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{m.id}</span>
                )}
              </div>
            ))
          ) : (
            <div style={{ padding: '12px', textAlign: 'center', color: 'var(--text-tertiary)', fontSize: '13px' }}>
              {models.length > 0 ? 'No matching models' : 'No models listed — type a model name manually'}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
