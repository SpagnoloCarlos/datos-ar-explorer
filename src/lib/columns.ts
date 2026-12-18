// Inferencia de tipos de columnas para armar gráficos automáticamente.

export type ColumnKind = 'number' | 'date' | 'text'

export interface Column {
  id: string
  kind: ColumnKind
}

export type Row = Record<string, unknown>

/** Convierte "1.234,5", "1234.5" o números a número. */
export function toNumber(v: unknown): number | null {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null
  if (typeof v !== 'string') return null
  const s = v.trim()
  if (!s) return null
  let norm = s
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) norm = s.replace(/\./g, '').replace(',', '.')
  else if (/^-?\d+,\d+$/.test(s)) norm = s.replace(',', '.')
  const n = Number(norm)
  return Number.isFinite(n) ? n : null
}

const DATE_RE = /^(\d{4})(-(\d{2})(-(\d{2}))?)?([T ].*)?$/
const DMY_RE = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/

export function toDate(v: unknown): number | null {
  if (typeof v !== 'string') return null
  const s = v.trim()
  const m = DATE_RE.exec(s)
  if (m && m[2]) {
    const t = Date.parse(`${m[1]}-${m[3]}-${m[5] ?? '01'}T00:00:00`)
    return Number.isNaN(t) ? null : t
  }
  const d = DMY_RE.exec(s)
  if (d) {
    const t = Date.parse(`${d[3]}-${d[2].padStart(2, '0')}-${d[1].padStart(2, '0')}T00:00:00`)
    return Number.isNaN(t) ? null : t
  }
  return null
}

export function inferColumns(ids: string[], rows: Row[], hint?: Record<string, string>): Column[] {
  const sample = rows.slice(0, 200)
  return ids
    .filter((id) => id !== '_id')
    .map((id) => {
      const t = hint?.[id]
      if (t && /^(int|float|numeric|double)/.test(t)) return { id, kind: 'number' as const }
      if (t && /^(timestamp|date)/.test(t)) return { id, kind: 'date' as const }
      const values = sample.map((r) => r[id]).filter((v) => v !== null && v !== undefined && v !== '')
      if (values.length === 0) return { id, kind: 'text' as const }
      const dates = values.filter((v) => toDate(v) !== null).length
      if (dates / values.length > 0.9) return { id, kind: 'date' as const }
      const nums = values.filter((v) => toNumber(v) !== null).length
      if (nums / values.length > 0.9) return { id, kind: 'number' as const }
      return { id, kind: 'text' as const }
    })
}

const YEAR_LIKE = /(^|_)(a[nñ]o|anio|year|periodo|fecha|indice_tiempo)(_|$)/i

/** Elige un eje X razonable y hasta tres series numéricas. */
export function suggestChart(cols: Column[]): { x: string; y: string[] } | null {
  const date = cols.find((c) => c.kind === 'date')
  const yearNum = cols.find((c) => c.kind === 'number' && YEAR_LIKE.test(c.id))
  const text = cols.find((c) => c.kind === 'text')
  const x = date ?? yearNum ?? text ?? null
  if (!x) return null
  const ys = cols.filter((c) => c.kind === 'number' && c.id !== x.id).slice(0, 3)
  if (ys.length === 0) return null
  return { x: x.id, y: ys.map((c) => c.id) }
}

export const prettyColumn = (id: string) => {
  const s = id.replace(/_/g, ' ').trim()
  return s.charAt(0).toUpperCase() + s.slice(1)
}

/** Columnas de texto con pocas categorías: sirven para separar una medida en varias series. */
export function splitCandidates(cols: Column[], rows: Row[], maxDistinct = 12): string[] {
  const sample = rows.slice(0, 2000)
  return cols
    .filter((c) => c.kind === 'text')
    .filter((c) => {
      const distinct = new Set(sample.map((r) => r[c.id]).filter((v) => v !== null && v !== undefined && v !== ''))
      return distinct.size >= 2 && distinct.size <= maxDistinct
    })
    .map((c) => c.id)
}
