import { Link, useNavigate } from 'react-router-dom'
import SearchBar from '../components/SearchBar.tsx'
import CatalogStrip from '../components/CatalogStrip.tsx'
import HBarList from '../components/HBarList.tsx'
import { ErrorState, Skeleton } from '../components/States.tsx'
import { useGroups, useOrganizations, useSearch } from '../hooks/queries.ts'
import { exploreLink } from '../hooks/useSearchState.ts'
import { formatNumber, formatRelative } from '../lib/format.ts'

const SUGGESTIONS = ['inflación', 'exportaciones', 'energía eléctrica', 'vacunación', 'transporte público', 'educación']

export default function Home() {
  const navigate = useNavigate()
  const recent = useSearch({ rows: 6, sort: 'metadata_modified desc', facets: true, facetLimit: 12 })
  const groups = useGroups()
  const orgs = useOrganizations()

  const total = recent.data?.count
  const orgCount = orgs.data?.filter((o) => o.package_count > 0).length
  const formats = recent.data?.search_facets.res_format?.items.slice().sort((a, b) => b.count - a.count) ?? []
  const topOrgs = recent.data?.search_facets.organization?.items.slice().sort((a, b) => b.count - a.count).slice(0, 10) ?? []

  return (
    <>
      <section className="bg-tinta pb-14 pt-10 text-white sm:pb-20 sm:pt-16">
        <div className="mx-auto max-w-6xl px-5">
          <h1 className="font-wide max-w-[18ch] text-4xl font-extrabold leading-[1.05] sm:text-6xl">Los datos públicos de Argentina, a la vista.</h1>
          <p className="mt-5 max-w-[60ch] text-lg text-white/80">
            {total && orgCount ? (
              <>
                Buscá entre <strong className="font-semibold text-white">{formatNumber(total)} conjuntos de datos</strong> que publican{' '}
                <strong className="font-semibold text-white">{orgCount} organismos nacionales</strong>. Leelos, graficalos y descargalos sin escribir código.
              </>
            ) : (
              'Buscá, leé y graficá los conjuntos de datos que publican los organismos nacionales, sin escribir código.'
            )}
          </p>
          <div className="mt-8 max-w-2xl">
            <SearchBar size="lg" onSearch={(q) => navigate(exploreLink({ q }))} placeholder="¿Qué dato estás buscando?" />
            <p className="mt-3 flex flex-wrap gap-2 text-sm text-white/70">
              <span>Probá con</span>
              {SUGGESTIONS.map((s) => (
                <Link key={s} to={exploreLink({ q: s })} className="rounded-full bg-white/10 px-2.5 py-0.5 text-white/90 hover:bg-white/20">
                  {s}
                </Link>
              ))}
            </p>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-5">
        <section className="-mt-8 rounded-2xl bg-surface p-5 shadow-sm ring-1 ring-line sm:-mt-10 sm:p-7" aria-labelledby="catalogo">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="catalogo" className="font-wide text-xl font-bold">
              Cómo se reparte el catálogo
            </h2>
            <Link to="/temas" className="text-sm text-link hover:underline">
              Ver todos los temas
            </Link>
          </div>
          {groups.isPending ? <Skeleton className="h-20" /> : groups.isError ? <ErrorState error={groups.error} onRetry={() => groups.refetch()} /> : <CatalogStrip groups={groups.data} />}
          <p className="mt-3 text-xs text-muted">Cada bloque es un tema y su ancho, la cantidad de datasets. Un dataset puede pertenecer a más de un tema.</p>
        </section>

        <div className="grid gap-12 py-14 lg:grid-cols-[1.2fr_1fr]">
          <section aria-labelledby="organismos">
            <div className="mb-4 flex items-baseline justify-between gap-2">
              <h2 id="organismos" className="font-wide text-xl font-bold">
                Organismos que más publican
              </h2>
              <Link to="/organismos" className="text-sm text-link hover:underline">
                Ver los {orgCount ?? 'demás'}
              </Link>
            </div>
            {recent.isPending ? (
              <Skeleton className="h-72" />
            ) : recent.isError ? (
              <ErrorState error={recent.error} onRetry={() => recent.refetch()} />
            ) : (
              <HBarList unit="datasets" items={topOrgs.map((o) => ({ key: o.name, label: o.display_name, value: o.count, to: exploreLink({ organismo: o.name }) }))} />
            )}

            {formats.length > 0 && (
              <div className="mt-10">
                <h2 className="font-wide text-xl font-bold">En qué formatos están</h2>
                <ul className="mt-4 flex flex-wrap gap-2">
                  {formats.map((f) => (
                    <li key={f.name}>
                      <Link to={exploreLink({ formato: f.name })} className="inline-flex items-baseline gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-sm hover:border-link">
                        <span className="font-semibold">{f.display_name}</span>
                        <span className="tabular-nums text-muted">{formatNumber(f.count)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          <section aria-labelledby="recientes">
            <div className="mb-4 flex items-baseline justify-between gap-2">
              <h2 id="recientes" className="font-wide text-xl font-bold">
                Actualizados hace poco
              </h2>
              <Link to="/datasets?orden=recientes" className="text-sm text-link hover:underline">
                Ver más
              </Link>
            </div>
            {recent.isPending ? (
              <Skeleton className="h-72" />
            ) : recent.data ? (
              <ol className="divide-y divide-line border-y border-line">
                {recent.data.results.map((p) => (
                  <li key={p.id}>
                    <Link to={`/datasets/${p.name}`} className="block py-3 hover:text-link">
                      <span className="font-medium leading-snug">{p.title}</span>
                      <span className="mt-0.5 block text-sm text-muted">
                        {p.organization?.title}, {formatRelative(p.metadata_modified)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
            ) : null}
          </section>
        </div>
      </div>
    </>
  )
}
