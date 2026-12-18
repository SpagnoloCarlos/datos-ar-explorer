import { PORTAL } from '../api/ckan.ts'

/** package_show trae el logo en image_url: puede venir vacío, como URL completa o como archivo subido al portal. */
export function orgImageUrl(raw?: string | null): string | undefined {
  const v = raw?.trim()
  if (!v) return undefined
  if (/^https?:\/\//i.test(v)) return v
  return `${PORTAL}/uploads/group/${v.replace(/^\/+/, '')}`
}
