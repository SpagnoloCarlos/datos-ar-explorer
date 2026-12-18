import type { CkanEnvelope, DatastoreResult, Group, Organization, Package, SearchResult } from './types.ts'

/** Prefijo del proxy local (ver vite.config.ts y vercel.json). */
export const API_BASE = '/ckan'
/** URL pública real de la API, para mostrar ejemplos copiables. */
export const PUBLIC_API = 'https://datos.gob.ar/api/3/action'
export const PORTAL = 'https://datos.gob.ar'

export class CkanError extends Error {}

type Params = Record<string, string | number | boolean | undefined | null>

export function buildQuery(params: Params): string {
  const sp = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === '') continue
    sp.set(k, String(v))
  }
  const s = sp.toString()
  return s ? `?${s}` : ''
}

async function call<T>(action: string, params: Params = {}, signal?: AbortSignal): Promise<T> {
  let res: Response
  try {
    res = await fetch(`${API_BASE}/${action}${buildQuery(params)}`, { signal })
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') throw e
    throw new CkanError('No hay conexión con el portal de datos. Revisá tu conexión y volvé a intentar.')
  }
  let body: CkanEnvelope<T> | undefined
  try {
    body = (await res.json()) as CkanEnvelope<T>
  } catch {
    throw new CkanError(`El portal respondió con un error (${res.status}).`)
  }
  if (!res.ok || !body.success) {
    if (res.status === 404) throw new CkanError('No encontramos ese recurso en el portal.')
    throw new CkanError(body.error?.message ?? `El portal respondió con un error (${res.status}).`)
  }
  return body.result
}

export const FACET_FIELDS = ['groups', 'organization', 'res_format', 'tags'] as const
export type FacetField = (typeof FACET_FIELDS)[number]

export interface SearchParams {
  q?: string
  fq?: string
  rows?: number
  start?: number
  sort?: string
  facets?: boolean
  facetLimit?: number
}

export function searchParamsToCkan(p: SearchParams): Params {
  return {
    q: p.q,
    fq: p.fq,
    rows: p.rows ?? 20,
    start: p.start,
    sort: p.sort,
    'facet.field': p.facets ? JSON.stringify(FACET_FIELDS) : undefined,
    'facet.limit': p.facets ? (p.facetLimit ?? 50) : undefined,
    'facet.mincount': p.facets ? 1 : undefined,
  }
}

export const searchPackages = (p: SearchParams, signal?: AbortSignal) =>
  call<SearchResult>('package_search', searchParamsToCkan(p), signal)

export const getPackage = (id: string, signal?: AbortSignal) => call<Package>('package_show', { id }, signal)

export const listOrganizations = (signal?: AbortSignal) =>
  call<Organization[]>('organization_list', { all_fields: true, limit: 1000 }, signal)

export const listGroups = (signal?: AbortSignal) =>
  call<Group[]>('group_list', { all_fields: true, limit: 1000 }, signal)

export interface DatastoreParams {
  resourceId: string
  limit?: number
  offset?: number
  q?: string
  sort?: string
}

export const datastoreSearch = (p: DatastoreParams, signal?: AbortSignal) =>
  call<DatastoreResult>(
    'datastore_search',
    { resource_id: p.resourceId, limit: p.limit ?? 50, offset: p.offset, q: p.q, sort: p.sort },
    signal,
  )

/** Descarga todas las filas (hasta un tope) para graficar. */
export async function datastoreAll(resourceId: string, max = 5000, signal?: AbortSignal): Promise<DatastoreResult> {
  const first = await datastoreSearch({ resourceId, limit: Math.min(max, 1000) }, signal)
  const records = [...first.records]
  while (records.length < Math.min(first.total, max)) {
    const page = await datastoreSearch({ resourceId, limit: 1000, offset: records.length }, signal)
    if (page.records.length === 0) break
    records.push(...page.records)
  }
  return { ...first, records: records.slice(0, max) }
}

/** Escapa un valor para usarlo dentro de una consulta fq de Solr. */
export const fqValue = (v: string) => `"${v.replace(/["\\]/g, '\\$&')}"`
