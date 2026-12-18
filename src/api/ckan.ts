import type { CkanEnvelope, DatastoreResult, Group, Organization, Package, SearchResult } from './types.ts'

/** URL pública real de la API. */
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

const TIMEOUT_MS = 25_000
let jsonpSeq = 0

/**
 * La API no envía cabeceras CORS y bloquea los pedidos desde centros de datos (Vercel, AWS),
 * así que no sirve un proxy en el servidor. CKAN acepta JSONP (parámetro `callback`):
 * el navegador del visitante consulta directo al portal.
 * Si el portal responde con error (404, 409, ...) no envuelve la respuesta y el script falla.
 */
function jsonp<T>(url: string, signal?: AbortSignal): Promise<CkanEnvelope<T>> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(new DOMException('Abortado', 'AbortError'))
    const name = `__ckan_cb_${Date.now().toString(36)}_${jsonpSeq++}`
    const script = document.createElement('script')
    const w = window as unknown as Record<string, unknown>

    const cleanup = () => {
      clearTimeout(timer)
      signal?.removeEventListener('abort', onAbort)
      script.remove()
      // Si la respuesta llega tarde, el callback no debe romper.
      w[name] = () => {}
      setTimeout(() => delete w[name], 60_000)
    }
    const onAbort = () => {
      cleanup()
      reject(new DOMException('Abortado', 'AbortError'))
    }
    const timer = setTimeout(() => {
      cleanup()
      reject(new CkanError('El portal de datos tardó demasiado en responder. Volvé a intentar en un rato.'))
    }, TIMEOUT_MS)

    w[name] = (data: CkanEnvelope<T>) => {
      cleanup()
      resolve(data)
    }
    script.onerror = () => {
      cleanup()
      reject(new CkanError('No encontramos esa información en el portal, o el portal no respondió. Revisá el enlace y volvé a intentar.'))
    }
    signal?.addEventListener('abort', onAbort)
    script.src = `${url}${url.includes('?') ? '&' : '?'}callback=${name}`
    script.async = true
    document.head.appendChild(script)
  })
}

async function call<T>(action: string, params: Params = {}, signal?: AbortSignal): Promise<T> {
  const body = await jsonp<T>(`${PUBLIC_API}/${action}${buildQuery(params)}`, signal)
  if (!body.success) throw new CkanError(body.error?.message ?? 'El portal respondió con un error.')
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
