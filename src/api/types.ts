export interface CkanEnvelope<T> {
  success: boolean
  result: T
  error?: { message?: string; __type?: string }
}

export interface Tag {
  name: string
  display_name: string
}

export interface GroupRef {
  name: string
  title: string
  display_name: string
  image_display_url?: string
}

export interface OrganizationRef {
  name: string
  title: string
  image_url?: string
  description?: string
}

export interface Resource {
  id: string
  package_id: string
  name: string
  description?: string
  format?: string
  url: string
  size?: number | null
  mimetype?: string | null
  last_modified?: string | null
  created?: string
  metadata_modified?: string
  datastore_active?: boolean
  distribution_fileName?: string
  distribution_byteSize?: number | string | null
}

export interface Package {
  id: string
  name: string
  title: string
  notes?: string
  url?: string
  license_title?: string
  metadata_created: string
  metadata_modified: string
  num_resources: number
  organization?: OrganizationRef | null
  groups: GroupRef[]
  tags: Tag[]
  resources: Resource[]
  dataset_accrualPeriodicity?: string
  dataset_publisher_name?: string
  dataset_issued?: string
  dataset_landingPage?: string
  dataset_source?: string
  author?: string | null
  maintainer?: string | null
}

export interface FacetItem {
  name: string
  display_name: string
  count: number
}

export interface SearchResult {
  count: number
  results: Package[]
  search_facets: Record<string, { title: string; items: FacetItem[] }>
}

export interface Organization {
  id: string
  name: string
  title: string
  display_name: string
  description?: string
  image_display_url?: string
  package_count: number
}

export type Group = Organization

export interface DatastoreField {
  id: string
  type: string
}

export interface DatastoreResult {
  total: number
  fields: DatastoreField[]
  records: Record<string, unknown>[]
}
