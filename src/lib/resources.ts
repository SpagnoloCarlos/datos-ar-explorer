import type { Resource } from '../api/types.ts'
import { PUBLIC_API } from '../api/ckan.ts'

export const isCsv = (r: Resource) =>
  (r.format ?? '').toUpperCase() === 'CSV' || /\.csv(\?|$)/i.test(r.url) || (r.mimetype ?? '').includes('csv')

export const isPreviewable = (r: Resource) => Boolean(r.datastore_active) || isCsv(r)

export const isGovHost = (url: string) => {
  try {
    const h = new URL(url).hostname
    return h === 'gob.ar' || h.endsWith('.gob.ar')
  } catch {
    return false
  }
}

export const resourceApiUrl = (r: Resource) =>
  r.datastore_active ? `${PUBLIC_API}/datastore_search?resource_id=${r.id}&limit=100` : `${PUBLIC_API}/resource_show?id=${r.id}`
