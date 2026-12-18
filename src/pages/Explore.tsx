import { useState } from 'react'
import { Link } from 'react-router-dom'
import SearchBar from '../components/SearchBar.tsx'
import FacetFilter from '../components/FacetFilter.tsx'
import DatasetCard from '../components/DatasetCard.tsx'
import Pagination from '../components/Pagination.tsx'
import { EmptyState, ErrorState, Skeleton } from '../components/States.tsx'
import { useSearch } from '../hooks/queries.ts'
import { filtersToSearch, PAGE_SIZE, SORTS, useSearchState, type SortKey } from '../hooks/useSearchState.ts'
import { formatNumber } from '../lib/format.ts'
import { apiUrlFor } from './ApiGuide.tsx'

export default function Explore() {
  const { filters, update, clear } = useSearchState()
  const search = filtersToSearch(filters)
  const query = useSearch(search)
  const [showFilters, setShowFilters] = useState(false)

  const facets = query.data?.search_facets
  const facetItems = (field: string) => facets?.[field]?.items ?? []
  const labelFor = (field: string, name: string) => facetItems(field).find((i) => i.name === name)?.display_name ?? name

  const single = (key: 'tema' | 'organismo' | 'formato') => (name: string) => update({ [key]: filters[key] === name ? null : name })
  const toggleTag = (name: string) =>
    update({ etiquetas: filters.etiquetas.includes(name) ? filters.etiquetas.filter((t) => t !== name) : [...filters.etiquetas, name] })

  const chips = [
    filters.tema && { key: 'tema', label: labelFor('groups', filters.tema), remove: () => update({ tema: null }) },
    filters.organismo && { key: 'org', label: labelFor('organization', filters.organismo), remove: () => update({ organismo: null }) },
    filters.formato && { key: 'fmt', label: filters.formato, remove: () => update({ formato: null }) },
    ...filters.etiquetas.map((t) => ({ key: `tag-${t}`, label: `#${t}`, remove: () => toggleTag(t) })),
  ].filter(Boolean) as { key: string; label: string; remove: () => void }[]

  const hasFilters = chips.length > 0 || filters.q

  const sidebar = (
    <div className="space-y-5">
      <FacetFilter title="Tema" items={facetItems('groups')} selected={filters.tema ? [filters.tema] : []} onToggle={single('tema')} />
      <FacetFilter title="Organismo" items={facetItems('organization')} selected={filters.organismo ? [filters.organismo] : []} onToggle={single('organismo')} searchable />
      <FacetFilter title="Formato" items={facetItems('res_format')} selected={filters.formato ? [filters.formato] : []} onToggle={single('formato')} />
      <FacetFilter title="Etiquetas" items={facetItems('tags')} selected={filters.etiquetas} onToggle={toggleTag} searchable initialVisible={8} />
    </div>
  )

  return (
    <div className="mx-auto max-w-6xl px-5 py-8">
      <h1 className="font-wide text-3xl font-extrabold">Explorar datasets</h1>
      <div className="mt-5 max-w-2xl">
        <SearchBar initial={filters.q} onSearch={(q) => update({ q })} />
      </div>

      <div className="mt-8 grid gap-10 lg:grid-cols-[17rem_minmax(0,1fr)]">
        <aside aria-label="Filtros">
          <button
            type="button"
            className="mb-4 w-full rounded-full border border-line px-4 py-2 text-sm font-medium lg:hidden"
            aria-expanded={showFilters}
            onClick={() => setShowFilters((s) => !s)}
          >
            {showFilters ? 'Ocultar filtros' : `Filtrar resultados${chips.length ? ` (${chips.length})` : ''}`}
          </button>
          <div className={`${showFilters ? 'block' : 'hidden'} lg:block`}>{query.isPending && !query.data ? <Skeleton className="h-96" /> : sidebar}</div>
        </aside>

        <section aria-live="polite" aria-busy={query.isFetching}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
            <p className="text-muted">
              {query.data ? (
                <>
                  <strong className="text-ink">{formatNumber(query.data.count)}</strong> {query.data.count === 1 ? 'resultado' : 'resultados'}
                  {filters.q && (
                    <>
                      {' '}
                      para <strong className="text-ink">“{filters.q}”</strong>
                    </>
                  )}
                </>
              ) : (
                'Buscando…'
              )}
            </p>
            <label className="flex items-center gap-2 text-sm">
              <span className="text-muted">Ordenar por</span>
              <select
                value={filters.orden}
                onChange={(e) => update({ orden: e.target.value as SortKey })}
                className="rounded-md border border-line bg-surface px-2 py-1.5"
              >
                {Object.entries(SORTS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {hasFilters && (
            <div className="flex flex-wrap items-center gap-2 border-b border-line py-3">
              {chips.map((c) => (
                <button key={c.key} type="button" onClick={c.remove} className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-3 py-1 text-sm hover:ring-1 hover:ring-link" aria-label={`Quitar filtro ${c.label}`}>
                  {c.label}
                  <span aria-hidden>×</span>
                </button>
              ))}
              <button type="button" onClick={clear} className="text-sm text-link hover:underline">
                Limpiar todo
              </button>
              <Link to={`/api?fq=${encodeURIComponent(search.fq ?? '')}&q=${encodeURIComponent(filters.q)}`} className="ml-auto text-sm text-muted hover:text-link" title={apiUrlFor(search)}>
                Ver esta búsqueda en la API
              </Link>
            </div>
          )}

          <div className={`mt-5 transition-opacity ${query.isFetching && query.isPlaceholderData ? 'opacity-50' : ''}`}>
            {query.isError ? (
              <ErrorState error={query.error} onRetry={() => query.refetch()} />
            ) : query.isPending ? (
              <div className="space-y-4">
                {Array.from({ length: 6 }, (_, i) => (
                  <Skeleton key={i} className="h-24" />
                ))}
              </div>
            ) : query.data.count === 0 ? (
              <EmptyState title="No hay datasets con esa combinación">
                <p>Probá con otras palabras o quitá algún filtro.</p>
                {hasFilters && (
                  <button type="button" onClick={clear} className="mt-3 text-link hover:underline">
                    Limpiar la búsqueda
                  </button>
                )}
              </EmptyState>
            ) : (
              <>
                {query.data.results.map((p) => (
                  <DatasetCard key={p.id} pkg={p} />
                ))}
                <Pagination page={filters.pagina} total={query.data.count} pageSize={PAGE_SIZE} onChange={(pagina) => {
                    update({ pagina })
                    window.scrollTo({ top: 0 })
                  }}
                />
              </>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
