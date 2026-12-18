import Papa from 'papaparse'
import type { Row } from './columns.ts'

export interface CsvPreview {
  fields: string[]
  rows: Row[]
  truncated: boolean
}

export const MAX_PREVIEW_ROWS = 5000

const MAX_DIRECT_BYTES = 5 * 1024 * 1024

/** Intenta leer el CSV directo desde el navegador (solo funciona si el sitio permite CORS). */
async function fetchDirect(url: string, signal?: AbortSignal): Promise<{ text: string; truncated: boolean } | null> {
  if (!url.startsWith('https://')) return null
  let res: Response
  try {
    res = await fetch(url, { signal, mode: 'cors', credentials: 'omit' })
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') throw e
    return null // CORS bloqueado o red: se prueba con el proxy.
  }
  if (!res.ok || !res.body) return null
  const reader = res.body.getReader()
  const chunks: Uint8Array[] = []
  let total = 0
  let truncated = false
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    chunks.push(value)
    total += value.byteLength
    if (total >= MAX_DIRECT_BYTES) {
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
  let text: string
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    text = new TextDecoder('windows-1252').decode(bytes)
  }
  return { text, truncated }
}

async function fetchViaProxy(url: string, signal?: AbortSignal): Promise<{ text: string; truncated: boolean }> {
  let res: Response
  try {
    res = await fetch(`/csv-proxy?url=${encodeURIComponent(url)}`, { signal })
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') throw e
    throw new Error(UNREACHABLE)
  }
  if (!res.ok) {
    let msg = `No se pudo obtener el archivo (${res.status}).`
    try {
      const body = (await res.json()) as { error?: string }
      if (body.error) msg = body.error
    } catch {
      /* respuesta sin JSON */
    }
    // 502/504: el sitio del organismo no responde a servidores externos.
    throw new Error(res.status === 502 || res.status === 504 ? UNREACHABLE : msg)
  }
  return { text: await res.text(), truncated: res.headers.get('x-truncated') === 'true' }
}

const UNREACHABLE =
  'El sitio del organismo no permite leer este archivo desde otra página. Descargalo para abrirlo en tu planilla de cálculo.'

export async function fetchCsvPreview(url: string, signal?: AbortSignal): Promise<CsvPreview> {
  const got = (await fetchDirect(url, signal)) ?? (await fetchViaProxy(url, signal))
  let text = got.text
  const truncatedByBytes = got.truncated
  if (truncatedByBytes) text = text.slice(0, text.lastIndexOf('\n'))
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1)

  const parsed = Papa.parse<Row>(text, {
    header: true,
    skipEmptyLines: true,
    preview: MAX_PREVIEW_ROWS,
    transformHeader: (h) => h.trim(),
  })
  const fields = (parsed.meta.fields ?? []).filter(Boolean)
  if (fields.length === 0) throw new Error('El archivo no parece ser un CSV con encabezados.')
  return {
    fields,
    rows: parsed.data,
    truncated: truncatedByBytes || parsed.data.length >= MAX_PREVIEW_ROWS,
  }
}
