import { keepPreviousData, useQuery } from '@tanstack/react-query'
import {
  datastoreAll,
  datastoreSearch,
  getPackage,
  listGroups,
  listOrganizations,
  searchPackages,
  type DatastoreParams,
  type SearchParams,
} from '../api/ckan.ts'
import { fetchCsvPreview } from '../lib/csv.ts'

const HOUR = 60 * 60 * 1000

export const useSearch = (p: SearchParams) =>
  useQuery({
    queryKey: ['search', p],
    queryFn: ({ signal }) => searchPackages(p, signal),
    placeholderData: keepPreviousData,
  })

export const usePackage = (id: string) =>
  useQuery({ queryKey: ['package', id], queryFn: ({ signal }) => getPackage(id, signal) })

export const useOrganizations = () =>
  useQuery({ queryKey: ['organizations'], queryFn: ({ signal }) => listOrganizations(signal), staleTime: HOUR })

export const useGroups = () =>
  useQuery({ queryKey: ['groups'], queryFn: ({ signal }) => listGroups(signal), staleTime: HOUR })

export const useDatastore = (p: DatastoreParams, enabled: boolean) =>
  useQuery({
    queryKey: ['datastore', p],
    queryFn: ({ signal }) => datastoreSearch(p, signal),
    enabled,
    placeholderData: keepPreviousData,
  })

export const useDatastoreAll = (resourceId: string, enabled: boolean) =>
  useQuery({
    queryKey: ['datastore-all', resourceId],
    queryFn: ({ signal }) => datastoreAll(resourceId, 5000, signal),
    enabled,
    staleTime: HOUR,
  })

export const useCsvPreview = (url: string, enabled: boolean) =>
  useQuery({
    queryKey: ['csv', url],
    queryFn: ({ signal }) => fetchCsvPreview(url, signal),
    enabled,
    staleTime: HOUR,
    retry: false,
  })
