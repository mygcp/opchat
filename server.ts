import { serve } from 'bun'
import { join, extname } from 'path'

const PORT = 3000
const ROOT = import.meta.dir

const mimeTypes: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
}

const external = [
  'react', 'react-dom', 'react-markdown', 'remark-gfm',
  'rehype-highlight', 'rehype-raw', 'idb', 'nanoid'
]

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': '*',
}

serve({
  port: PORT,
  async fetch(req) {
    const url = new URL(req.url)
    let path = url.pathname

    // API proxy to bypass CORS - format: /api-proxy?url=<encoded-url>
    if (path === '/api-proxy') {
      const targetUrl = url.searchParams.get('url')
      if (!targetUrl) {
        return new Response(JSON.stringify({ error: 'Missing url parameter' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        })
      }

      if (req.method === 'OPTIONS') {
        return new Response(null, { headers: corsHeaders, status: 204 })
      }

      try {
        const headers = new Headers(req.headers)
        headers.delete('host')
        headers.delete('origin')
        headers.delete('referer')

        const response = await fetch(targetUrl, {
          method: req.method,
          headers,
          body: req.body
        })

        const responseHeaders = new Headers()
        responseHeaders.set('Access-Control-Allow-Origin', '*')
        responseHeaders.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
        responseHeaders.set('Access-Control-Allow-Headers', '*')

        const contentType = response.headers.get('Content-Type')
        if (contentType) responseHeaders.set('Content-Type', contentType)

        return new Response(response.body, {
          status: response.status,
          headers: responseHeaders
        })
      } catch (err) {
        return new Response(JSON.stringify({ error: 'Proxy error', details: err instanceof Error ? err.message : 'Unknown' }), {
          status: 502,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        })
      }
    }

    if (path === '/') path = '/index.html'

    const filePath = join(ROOT, path.startsWith('/') ? path.slice(1) : path)
    const ext = extname(filePath)

    if (['.tsx', '.ts', '.jsx'].includes(ext)) {
      try {
        const file = Bun.file(filePath)
        if (await file.exists()) {
          const result = await Bun.build({
            entrypoints: [filePath],
            target: 'browser',
            external,
            format: 'esm'
          })

          if (result.success && result.outputs.length > 0) {
            const text = await result.outputs[0].text()
            return new Response(text, {
              headers: {
                'Content-Type': 'text/javascript',
                'Cache-Control': 'no-cache'
              }
            })
          }
        }
      } catch (err) {
        return new Response(`Build error: ${err instanceof Error ? err.message : 'Unknown'}`, { status: 500 })
      }
    }

    try {
      const file = Bun.file(filePath)
      if (await file.exists()) {
        const mime = mimeTypes[ext] || 'application/octet-stream'
        return new Response(file, { headers: { 'Content-Type': mime } })
      }
    } catch {}

    try {
      const index = Bun.file(join(ROOT, 'index.html'))
      if (await index.exists()) {
        return new Response(index, { headers: { 'Content-Type': 'text/html' } })
      }
    } catch {}

    return new Response('Not Found', { status: 404 })
  },
  development: true
})

console.log(`Server running at http://localhost:${PORT}`)
