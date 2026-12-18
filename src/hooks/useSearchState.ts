import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { fqValue, type SearchParams } from '../api/ckan.ts'

export const PAGE_SIZE = 20

export const SORTS = {
  relevancia: { label: 'Más relevantes', value: 'score desc, metadata_modified desc' },
  recientes: { label: 'Actualizados recientemente', value: 'metadata_modified desc' },
  nuevos: { label: 'Publicados recientemente', value: 'metadata_created desc' },
  nombre: { label: 'Nombre (A a Z)', value: 'title_string asc' },
} as const
export type SortKey = keyof typeof SORTS

export interface Filters {
  q: string
  tema: string | null
  organismo: string | null
  formato: string | null
  etiquetas: string[]
  orden: SortKey
  pagina: number
}

/** Mapa entre el parámetro de la URL y el campo de faceta de CKAN. */
export const FILTER_FIELDS = {
  tema: 'groups',
  organismo: 'organization',
  formato: 'res_format',
} as const

export function filtersToFq(f: Pick<Filters, 'tema' | 'organismo' | 'formato' | 'etiquetas'>): string | undefined {
  const parts: string[] = []
  if (f.tema) parts.push(`groups:${fqValue(f.tema)}`)
  if (f.organismo) parts.push(`organization:${fqValue(f.organismo)}`)
  if (f.formato) parts.push(`res_format:${fqValue(f.formato)}`)
  for (const t of f.etiquetas) parts.push(`tags:${fqValue(t)}`)
  return parts.length ? parts.join(' AND ') : undefined
}

export function filtersToSearch(f: Filters): SearchParams {
  return {
    q: f.q || undefined,
    fq: filtersToFq(f),
    rows: PAGE_SIZE,
    start: (f.pagina - 1) * PAGE_SIZE,
    sort: f.q || f.orden !== 'relevancia' ? SORTS[f.orden].value : SORTS.recientes.value,
    facets: true,
  }
}

export function useSearchState() {
  const [sp, setSp] = useSearchParams()

  const filters: Filters = useMemo(() => {
    const orden = sp.get('orden') as SortKey | null
    return {
      q: sp.get('q') ?? '',
      tema: sp.get('tema'),
      organismo: sp.get('organismo'),
      formato: sp.get('formato'),
      etiquetas: sp.getAll('etiqueta'),
      orden: orden && orden in SORTS ? orden : 'relevancia',
      pagina: Math.max(1, Number(sp.get('pagina')) || 1),
    }
  }, [sp])

  const update = (patch: Partial<Filters>) => {
    const next = { ...filters, pagina: 1, ...patch }
    const out = new URLSearchParams()
    if (next.q) out.set('q', next.q)
    if (next.tema) out.set('tema', next.tema)
    if (next.organismo) out.set('organismo', next.organismo)
    if (next.formato) out.set('formato', next.formato)
    for (const t of next.etiquetas) out.append('etiqueta', t)
    if (next.orden !== 'relevancia') out.set('orden', next.orden)
    if (next.pagina > 1) out.set('pagina', String(next.pagina))
    setSp(out)
  }

  const clear = () => setSp(new URLSearchParams())

  return { filters, update, clear }
}

/** Arma un link a /datasets con filtros. */
export function exploreLink(p: { q?: string; tema?: string; organismo?: string; formato?: string; etiqueta?: string }) {
  const sp = new URLSearchParams()
  for (const [k, v] of Object.entries(p)) if (v) sp.set(k, v)
  const s = sp.toString()
  return `/datasets${s ? `?${s}` : ''}`
}
