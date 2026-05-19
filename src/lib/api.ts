import type { Message } from '../types'

export interface ChatCompletionRequest {
  model: string
  messages: { role: string; content: string }[]
  temperature?: number
  top_p?: number
  max_tokens?: number
  stream?: boolean
  reasoning_effort?: 'low' | 'medium' | 'high'
}

export interface ChatCompletionChunk {
  id: string
  choices: {
    delta: { content?: string; role?: string }
    finish_reason: string | null
  }[]
  usage?: {
    prompt_tokens: number
    completion_tokens: number
    total_tokens: number
  }
}

export interface ChatCompletionResponse {
  id: string
  choices: {
    message: { role: string; content: string }
    finish_reason: string
  }[]
  usage: {
    prompt_tokens: number
    completion_tokens: number
    total_tokens: number
  }
}

function stripTrailingSlash(url: string): string {
  return url.replace(/\/+$/, '')
}

function withProxy(url: string): string {
  return typeof window !== 'undefined' ? `/api-proxy?url=${encodeURIComponent(url)}` : url
}

function buildChatUrl(apiUrl: string): string {
  const url = stripTrailingSlash(apiUrl)
  const chatUrl = url.includes('/chat/completions') || url.includes('/ai/v1')
    ? url
    : `${url}/chat/completions`
  return withProxy(chatUrl)
}

function buildModelsUrl(apiUrl: string): string {
  const url = stripTrailingSlash(apiUrl)
  let modelsUrl: string
  if (url.endsWith('/chat/completions')) {
    modelsUrl = url.replace(/\/chat\/completions$/, '/models')
  } else if (url.endsWith('/models')) {
    modelsUrl = url
  } else if (url.includes('/ai/v1')) {
    modelsUrl = url.endsWith('/') ? `${url}models` : `${url}/models`
  } else {
    modelsUrl = `${url}/models`
  }
  try {
    const host = new URL(url).hostname
    if (host.includes('openrouter')) {
      const sep = modelsUrl.includes('?') ? '&' : '?'
      modelsUrl += `${sep}output_modalities=text`
    }
  } catch {}
  return withProxy(modelsUrl)
}

async function getErrorMessage(response: Response): Promise<string> {
  try {
    const contentType = response.headers.get('content-type') || ''
    if (contentType.includes('application/json')) {
      const data = await response.json()
      if (data.error) {
        if (typeof data.error === 'string') return data.error
        if (data.error.message) return data.error.message
        return JSON.stringify(data.error)
      }
      if (data.errors && data.errors.length > 0) {
        return data.errors.map((e: any) => e.message).join(', ')
      }
      return `API error (${response.status})`
    }
    const text = await response.text()
    return text ? text.slice(0, 200) : `API error (${response.status})`
  } catch {
    return `API error (${response.status})`
  }
}

export async function* streamChatCompletion(
  apiUrl: string,
  apiKey: string,
  request: ChatCompletionRequest,
  signal?: AbortSignal
): AsyncGenerator<string, ChatCompletionChunk['usage'] | undefined> {
  const url = buildChatUrl(apiUrl)
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({ ...request, stream: true }),
    signal
  })

  if (!response.ok) {
    const msg = await getErrorMessage(response)
    throw new Error(msg)
  }

  const reader = response.body?.getReader()
  if (!reader) throw new Error('No response body from server')

  const decoder = new TextDecoder()
  let buffer = ''
  let usage: ChatCompletionChunk['usage'] | undefined

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() || ''
      for (const line of lines) {
        const trimmed = line.trim()
        if (!trimmed || trimmed === 'data: [DONE]') continue
        if (!trimmed.startsWith('data: ')) continue
        try {
          const json: ChatCompletionChunk = JSON.parse(trimmed.slice(6))
          const content = json.choices[0]?.delta?.content
          if (content) yield content
          if (json.usage) usage = json.usage
        } catch { /* skip malformed */ }
      }
    }
  } finally {
    reader.releaseLock()
  }
  return usage
}

export async function chatCompletion(
  apiUrl: string,
  apiKey: string,
  request: ChatCompletionRequest
): Promise<ChatCompletionResponse> {
  const url = buildChatUrl(apiUrl)
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({ ...request, stream: false })
  })
  if (!response.ok) {
    const msg = await getErrorMessage(response)
    throw new Error(msg)
  }
  return response.json()
}

export async function fetchModels(
  apiUrl: string,
  apiKey: string
): Promise<{ id: string; name?: string }[]> {
  try {
    const host = new URL(apiUrl).hostname
    if (host.includes('cloudflare')) {
      const base = apiUrl.replace(/\/ai\/v1.*$/, '')
      const searchUrl = withProxy(`${base}/ai/models/search?task=Text+Generation`)
      try {
        const res = await fetch(searchUrl, {
          headers: { 'Authorization': `Bearer ${apiKey}`, 'Content-Type': 'application/json' }
        })
        if (res.ok) {
          const data = await res.json()
          if (data.result && Array.isArray(data.result)) {
            return data.result.map((m: any) => ({ id: m.id || m.name, name: m.name || m.id }))
          }
        }
      } catch {}
      return [
        { id: '@cf/meta/llama-3.1-8b-instruct', name: 'Llama 3.1 8B Instruct' },
        { id: '@cf/meta/llama-3-8b-instruct', name: 'Llama 3 8B Instruct' },
        { id: '@cf/qwen/qwen1.5-7b-chat', name: 'Qwen 1.5 7B Chat' },
        { id: '@cf/google/gemma-7b-it', name: 'Gemma 7B IT' },
        { id: '@cf/mistral/mistral-7b-instruct-v0.2', name: 'Mistral 7B Instruct v0.2' },
        { id: '@cf/tinyllama/tinyllama-1.1b-chat-v1.0', name: 'TinyLlama 1.1B Chat v1.0' },
      ]
    }
  } catch {}

  const url = buildModelsUrl(apiUrl)
  try {
    const response = await fetch(url, {
      headers: { 'Authorization': `Bearer ${apiKey}`, 'Content-Type': 'application/json' }
    })
    if (!response.ok) return []
    const data = await response.json()
    if (data.data) {
      let items = data.data.map((m: any) => ({ id: m.id, name: m.name, modality: m.architecture?.modality }))
      if (items.some(m => m.modality)) {
        items = items.filter(m => m.modality === 'text->text')
      }
      return items.map(({ id, name }) => ({ id, name }))
    }
    if (data.result && Array.isArray(data.result)) {
      return data.result.map((m: any) => ({ id: m.id || m.name, name: m.name || m.id }))
    }
    return []
  } catch {
    return []
  }
}

export async function validateConnection(
  apiUrl: string,
  apiKey: string
): Promise<{ ok: boolean; error?: string; models?: string[] }> {
  if (!apiUrl) return { ok: false, error: 'API URL is required' }
  if (!apiKey) return { ok: false, error: 'API Key is required' }

  const models = await fetchModels(apiUrl, apiKey)
  if (models.length > 0) {
    return { ok: true, models: models.map(m => m.id) }
  }

  try {
    const res = await fetch(buildModelsUrl(apiUrl), { signal: AbortSignal.timeout(5000) })
    if (res.status) return { ok: true, error: 'Connected, but unable to fetch model list. Try entering model name manually.' }
  } catch {}

  try {
    const res = await fetch(buildChatUrl(apiUrl), { signal: AbortSignal.timeout(5000) })
    if (res.status) return { ok: true, error: 'Connected, but unable to fetch model list. Try entering model name manually.' }
  } catch {}

  return { ok: false, error: 'Failed to fetch' }
}

export function messagesToOpenAI(messages: Message[]): { role: string; content: string }[] {
  return messages.map(m => ({ role: m.role, content: m.content }))
}

export function formatErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    const msg = error.message
    if (msg.includes('Failed to fetch') || msg.includes('NetworkError')) {
      return 'Tidak bisa terhubung ke server. Pastikan API URL benar dan server sedang berjalan. Jika menggunakan localhost, pastikan CORS diaktifkan.'
    }
    if (msg.includes('401') || msg.toLowerCase().includes('unauthorized') || msg.toLowerCase().includes('authentication')) {
      return 'API Key tidak valid atau tidak punya akses. Periksa kembali API Key kamu.'
    }
    if (msg.includes('403') || msg.toLowerCase().includes('forbidden')) {
      return 'Akses ditolak. API Key mungkin tidak punya permission untuk model ini.'
    }
    if (msg.includes('404') || msg.toLowerCase().includes('not found')) {
      return 'Model atau endpoint tidak ditemukan. Periksa API URL dan nama model.'
    }
    if (msg.includes('429') || msg.toLowerCase().includes('rate limit') || msg.toLowerCase().includes('too many')) {
      return 'Terlalu banyak permintaan. Tunggu sebentar lalu coba lagi.'
    }
    if (msg.includes('500') || msg.includes('502') || msg.includes('503') || msg.toLowerCase().includes('internal server error') || msg.toLowerCase().includes('bad gateway')) {
      return 'Server sedang error. Coba lagi nanti.'
    }
    return msg
  }
  return 'Terjadi kesalahan yang tidak diketahui'
}
