// Lógica compartida del proxy de CSV (middleware de Vite y función de Vercel).
// Solo permite descargar archivos de dominios del Estado argentino (*.gob.ar),
// para que no funcione como un proxy abierto.

export const MAX_BYTES = 5 * 1024 * 1024
export const TIMEOUT_MS = 20_000

export type ProxyResult =
  | { ok: true; body: string; truncated: boolean; contentType: string }
  | { ok: false; status: number; error: string }

export function validateTarget(raw: string | null): URL | string {
  if (!raw) return 'Falta el parámetro url.'
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    return 'La url no es válida.'
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return 'Solo se aceptan urls http o https.'
  const host = url.hostname.toLowerCase()
  if (!(host === 'gob.ar' || host.endsWith('.gob.ar'))) {
    return 'Solo se pueden previsualizar archivos de dominios .gob.ar.'
  }
  if (url.port && url.port !== '80' && url.port !== '443') return 'Puerto no permitido.'
  return url
}

export async function fetchCsv(raw: string | null): Promise<ProxyResult> {
  const target = validateTarget(raw)
  if (typeof target === 'string') return { ok: false, status: 400, error: target }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
  try {
    // redirect manual: cada salto se vuelve a validar contra la allowlist.
    let current = target
    let res: Response | undefined
    for (let hops = 0; hops < 5; hops++) {
      res = await fetch(current, { redirect: 'manual', signal: controller.signal })
      if (res.status >= 300 && res.status < 400 && res.headers.get('location')) {
        const next = validateTarget(new URL(res.headers.get('location')!, current).toString())
        if (typeof next === 'string') return { ok: false, status: 400, error: next }
        current = next
        continue
      }
      break
    }
    if (!res || !res.ok || !res.body) {
      return { ok: false, status: 502, error: `El servidor de origen respondió ${res?.status ?? 'sin datos'}.` }
    }

    const reader = res.body.getReader()
    const chunks: Uint8Array[] = []
    let total = 0
    let truncated = false
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      chunks.push(value)
      total += value.byteLength
      if (total >= MAX_BYTES) {
        truncated = true
        await reader.cancel()
        break
      }
    }
    const bytes = new Uint8Array(total)
    let offset = 0
    for (const c of chunks) {
      bytes.set(c, offset)
      offset += c.byteLength
    }
    const contentType = res.headers.get('content-type') ?? ''
    const charset = /charset=([^;]+)/i.exec(contentType)?.[1]?.trim().toLowerCase()
    let body: string
    try {
      body = new TextDecoder(charset || 'utf-8', { fatal: !charset }).decode(bytes)
    } catch {
      // Muchos CSV públicos vienen en Latin-1 sin declararlo.
      body = new TextDecoder('windows-1252').decode(bytes)
    }
    return { ok: true, body, truncated, contentType: 'text/csv; charset=utf-8' }
  } catch (e) {
    const aborted = e instanceof Error && e.name === 'AbortError'
    return { ok: false, status: 504, error: aborted ? 'El origen tardó demasiado en responder.' : 'No se pudo descargar el archivo.' }
  } finally {
    clearTimeout(timer)
  }
}

export function toResponse(result: ProxyResult): Response {
  if (!result.ok) {
    return new Response(JSON.stringify({ error: result.error }), {
      status: result.status,
      headers: { 'content-type': 'application/json; charset=utf-8' },
    })
  }
  return new Response(result.body, {
    status: 200,
    headers: {
      'content-type': result.contentType,
      'x-truncated': String(result.truncated),
      'cache-control': 'public, max-age=3600',
    },
  })
}
