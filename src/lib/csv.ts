import Papa from 'papaparse'
import type { Row } from './columns.ts'

export interface CsvPreview {
  fields: string[]
  rows: Row[]
  truncated: boolean
}

export const MAX_PREVIEW_ROWS = 5000

export async function fetchCsvPreview(url: string, signal?: AbortSignal): Promise<CsvPreview> {
  const res = await fetch(`/csv-proxy?url=${encodeURIComponent(url)}`, { signal })
  if (!res.ok) {
    let msg = `No se pudo obtener el archivo (${res.status}).`
    try {
      const body = (await res.json()) as { error?: string }
      if (body.error) msg = body.error
    } catch {
      /* respuesta sin JSON */
    }
    throw new Error(msg)
  }
  let text = await res.text()
  const truncatedByBytes = res.headers.get('x-truncated') === 'true'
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
