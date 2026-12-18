const nf = new Intl.NumberFormat('es-AR')
export const formatNumber = (n: number) => nf.format(n)

export function formatCompact(n: number): string {
  return new Intl.NumberFormat('es-AR', { notation: 'compact', maximumFractionDigits: 1 }).format(n)
}

export function formatDate(iso?: string | null): string {
  if (!iso) return 'Sin fecha'
  const d = new Date(iso.length === 10 ? `${iso}T12:00:00` : iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString('es-AR', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function formatRelative(iso?: string | null): string {
  if (!iso) return ''
  const d = new Date(iso)
  const days = Math.round((Date.now() - d.getTime()) / 86_400_000)
  if (Number.isNaN(days)) return ''
  if (days <= 0) return 'hoy'
  if (days === 1) return 'ayer'
  if (days < 30) return `hace ${days} días`
  const months = Math.round(days / 30)
  if (months < 12) return months === 1 ? 'hace 1 mes' : `hace ${months} meses`
  const years = Math.round(days / 365)
  return years === 1 ? 'hace 1 año' : `hace ${years} años`
}

export function formatBytes(value?: number | string | null): string | null {
  const n = typeof value === 'string' ? Number(value) : value
  if (!n || Number.isNaN(n) || n <= 0) return null
  const units = ['B', 'KB', 'MB', 'GB']
  let i = 0
  let v = n
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024
    i++
  }
  return `${v.toLocaleString('es-AR', { maximumFractionDigits: v < 10 ? 1 : 0 })} ${units[i]}`
}

const PERIODS: Record<string, string> = {
  'R/P10Y': 'Cada diez años',
  'R/P4Y': 'Cada cuatro años',
  'R/P3Y': 'Cada tres años',
  'R/P2Y': 'Cada dos años',
  'R/P1Y': 'Anual',
  'R/P6M': 'Semestral',
  'R/P4M': 'Cuatrimestral',
  'R/P3M': 'Trimestral',
  'R/P2M': 'Bimestral',
  'R/P1M': 'Mensual',
  'R/P0.5M': 'Quincenal',
  'R/P2W': 'Quincenal',
  'R/P1W': 'Semanal',
  'R/P0.33W': 'Tres veces por semana',
  'R/P0.5W': 'Dos veces por semana',
  'R/P1D': 'Diaria',
  'R/PT1H': 'Cada hora',
  'R/PT1S': 'Continua',
  eventual: 'Eventual',
}

/** Traduce la periodicidad ISO 8601 del perfil DCAT-AR a texto legible. */
export function formatPeriodicity(code?: string | null): string | null {
  if (!code) return null
  if (PERIODS[code]) return PERIODS[code]
  const m = /^R\/P(\d+(?:\.\d+)?)([YMWD])$/.exec(code)
  if (!m) return code
  const unit = { Y: ['año', 'años'], M: ['mes', 'meses'], W: ['semana', 'semanas'], D: ['día', 'días'] }[m[2] as 'Y']
  return Number(m[1]) === 1 ? `Cada ${unit[0]}` : `Cada ${m[1]} ${unit[1]}`
}

export function normalizeFormat(f?: string | null): string {
  const v = (f ?? '').trim()
  return v ? v.toUpperCase() : 'SIN FORMATO'
}

/** Quita marcado Markdown básico para mostrar resúmenes en una línea. */
export function plainText(md?: string | null): string {
  return (md ?? '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[*_`#>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

export const pluralize = (n: number, one: string, many: string) => `${formatNumber(n)} ${n === 1 ? one : many}`
