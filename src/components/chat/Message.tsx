import { memo, useState, useCallback, useMemo, type ReactNode } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import rehypeHighlight from 'rehype-highlight'
import type { Message } from '../../types'
import { useApp } from '../../store/AppContext'

function extractText(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(extractText).join('')
  if (node && typeof node === 'object' && 'props' in node) {
    return extractText((node as React.ReactElement).props.children)
  }
  return ''
}

interface CodeBlockProps {
  className?: string
  children: ReactNode
  codeWrap: boolean
}

function HtmlPreview({ code }: { code: string }) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <button className="copy-btn" onClick={() => setOpen(true)} style={{ marginRight: '6px' }}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ marginRight: '4px', verticalAlign: 'middle' }}>
          <polygon points="5 3 19 12 5 21 5 3"/>
        </svg>
        Preview
      </button>
      {open && (
        <div
          style={{
            position: 'fixed', inset: 0, zIndex: 9999,
            background: 'rgba(0,0,0,0.6)', display: 'flex',
            alignItems: 'center', justifyContent: 'center', padding: '24px'
          }}
          onClick={() => setOpen(false)}
        >
          <div
            style={{
              width: '100%', maxWidth: '900px', height: '80vh',
              background: '#fff', borderRadius: '8px', overflow: 'hidden',
              display: 'flex', flexDirection: 'column'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', background: '#1e1e1e', color: '#ccc', fontSize: '13px' }}>
              <span>Preview</span>
              <button onClick={() => setOpen(false)} style={{ color: '#ccc', padding: '4px' }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
              </button>
            </div>
            <iframe
              sandbox="allow-scripts"
              srcDoc={code}
              style={{ flex: 1, border: 'none', width: '100%' }}
              title="HTML Preview"
            />
          </div>
        </div>
      )}
    </>
  )
}

function CodeBlock({ className, children, codeWrap, ...props }: CodeBlockProps & Record<string, unknown>) {
  const [copied, setCopied] = useState(false)
  const match = /language-(\w+)/.exec(className || '')
  const lang = match?.[1] || ''
  const rawCode = extractText(children)

  const copyCode = useCallback(() => {
    navigator.clipboard.writeText(rawCode.replace(/\n$/, ''))
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }, [rawCode])

  return (
    <div style={{ marginBottom: '12px' }}>
      <div className="code-header">
        <span>{lang || 'code'}</span>
        <span style={{ display: 'flex', gap: '4px' }}>
          {lang === 'html' && <HtmlPreview code={rawCode} />}
          <button className="copy-btn" onClick={copyCode}>
            {copied ? 'Copied' : 'Copy'}
          </button>
        </span>
      </div>
      <pre style={{ margin: 0, whiteSpace: codeWrap ? 'pre-wrap' : 'pre', wordBreak: codeWrap ? 'break-word' : 'normal' }}>
        <code className={className} {...props}>{children}</code>
      </pre>
    </div>
  )
}

interface MessageProps {
  message: Message
}

function MessageInner({ message }: MessageProps) {
  const [copied, setCopied] = useState(false)
  const isUser = message.role === 'user'
  const { settings } = useApp()

  const copyContent = useCallback(() => {
    navigator.clipboard.writeText(message.content)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }, [message.content])

  const components = useMemo(() => ({
    code({ className, children, ...props }: { className?: string; children: ReactNode }) {
      const hasLang = /language-(\w+)/.exec(className || '')
      const isInline = !hasLang && !extractText(children).includes('\n')
      if (isInline) return <code className={className} {...props}>{children}</code>
      return <CodeBlock className={className} codeWrap={settings.codeWrap} {...props}>{children}</CodeBlock>
    },
    table({ children }: { children: ReactNode }) { return <div style={{ overflowX: 'auto' }}><table>{children}</table></div> }
  }), [settings.codeWrap])

  return (
    <div className={`message ${message.role} fade-in`}>
      <div className="message-avatar">{isUser ? 'U' : 'AI'}</div>
      <div className="message-content">
        {isUser ? (
          <div style={{ whiteSpace: 'pre-wrap' }}>{message.content}</div>
        ) : (
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            rehypePlugins={[rehypeHighlight]}
            components={components}
          >{message.content}</ReactMarkdown>
        )}
        <div style={{ display: 'flex', gap: '8px', marginTop: '8px', alignItems: 'center' }}>
          <button className="btn btn-ghost btn-sm" onClick={copyContent} style={{ padding: '4px 8px', fontSize: '11px' }}>{copied ? 'Copied' : 'Copy'}</button>
          {message.usage && (
            <span className="token-count">
              <span>↑{message.usage.promptTokens}</span>
              <span style={{ margin: '0 2px' }}>·</span>
              <span>↓{message.usage.completionTokens}</span>
              <span style={{ margin: '0 2px' }}>·</span>
              <span>{message.usage.totalTokens} tok</span>
              {message.usage.duration ? (
                <>
                  <span style={{ margin: '0 2px' }}>·</span>
                  <span>{message.usage.completionTokens > 0 ? (message.usage.completionTokens / (message.usage.duration / 1000)).toFixed(0) : 0} tok/s</span>
                  <span style={{ margin: '0 2px' }}>·</span>
                  <span>{(message.usage.duration / 1000).toFixed(1)}s</span>
                </>
              ) : null}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

export const Message = memo(MessageInner)
