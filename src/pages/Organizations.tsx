import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import OrgLogo from '../components/OrgLogo.tsx'
import { ErrorState, Skeleton } from '../components/States.tsx'
import { useOrganizations } from '../hooks/queries.ts'
import { exploreLink } from '../hooks/useSearchState.ts'
import { formatNumber, pluralize } from '../lib/format.ts'

type Order = 'cantidad' | 'nombre'

export default function Organizations() {
  const { data, isPending, isError, error, refetch } = useOrganizations()
  const [filter, setFilter] = useState('')
  const [order, setOrder] = useState<Order>('cantidad')

  const list = useMemo(() => {
    const f = filter.trim().toLowerCase()
    return (data ?? [])
      .filter((o) => o.package_count > 0 && (!f || o.display_name.toLowerCase().includes(f)))
      .sort((a, b) => (order === 'cantidad' ? b.package_count - a.package_count : a.display_name.localeCompare(b.display_name, 'es')))
  }, [data, filter, order])

  return (
    <div className="mx-auto max-w-6xl px-5 py-8">
      <h1 className="font-wide text-3xl font-extrabold">Organismos</h1>
      <p className="mt-2 max-w-[60ch] text-muted">
        {data ? `${pluralize(data.filter((o) => o.package_count > 0).length, 'organismo publica', 'organismos publican')} datos en el portal.` : 'Quién publica datos en el portal.'} Elegí uno para ver
        sus datasets.
      </p>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <input
          type="search"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Buscar organismo"
          aria-label="Buscar organismo"
          className="w-full max-w-sm rounded-full border border-line bg-surface px-4 py-2"
        />
        <label className="flex items-center gap-2 text-sm">
          <span className="text-muted">Ordenar por</span>
          <select value={order} onChange={(e) => setOrder(e.target.value as Order)} className="rounded-md border border-line bg-surface px-2 py-1.5">
            <option value="cantidad">Cantidad de datasets</option>
            <option value="nombre">Nombre</option>
          </select>
        </label>
      </div>

      <div className="mt-8">
        {isPending ? (
          <Skeleton className="h-96" />
        ) : isError ? (
          <ErrorState error={error} onRetry={() => refetch()} />
        ) : list.length === 0 ? (
          <p className="text-muted">Ningún organismo coincide con “{filter}”.</p>
        ) : (
          <ul className="grid gap-x-8 sm:grid-cols-2">
            {list.map((o) => (
              <li key={o.id} className="border-b border-line">
                <Link to={exploreLink({ organismo: o.name })} className="flex items-center gap-4 py-3 hover:text-link">
                  <OrgLogo src={o.image_display_url} />
                  <span className="min-w-0 flex-1 leading-snug">{o.display_name}</span>
                  <span className="shrink-0 text-sm tabular-nums text-muted">{formatNumber(o.package_count)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
