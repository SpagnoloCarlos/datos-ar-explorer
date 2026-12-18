import { useMemo, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import type { Resource } from '../api/types.ts'
import ChartBuilder from '../components/ChartBuilder.tsx'
import CopyButton from '../components/CopyButton.tsx'
import DataTable from '../components/DataTable.tsx'
import FormatBadge from '../components/FormatBadge.tsx'
import { EmptyState, ErrorState, PageSkeleton, Skeleton } from '../components/States.tsx'
import { useCsvPreview, useDatastore, useDatastoreAll, usePackage } from '../hooks/queries.ts'
import { inferColumns } from '../lib/columns.ts'
import { formatBytes, formatNumber } from '../lib/format.ts'
import { isCsv, isGovHost, resourceApiUrl } from '../lib/resources.ts'

const TABLE_PAGE = 50

function Section({ title, children, aside }: { title: string; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <section className="mt-10">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-wide text-xl font-bold">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  )
}

function DatastoreView({ resource }: { resource: Resource }) {
  const [page, setPage] = useState(0)
  const [q, setQ] = useState('')
  const [draft, setDraft] = useState('')
  const table = useDatastore({ resourceId: resource.id, limit: TABLE_PAGE, offset: page * TABLE_PAGE, q: q || undefined }, true)
  const all = useDatastoreAll(resource.id, true)

  const hints = useMemo(() => Object.fromEntries((all.data?.fields ?? table.data?.fields ?? []).map((f) => [f.id, f.type])), [all.data, table.data])
  const columns = useMemo(
    () => inferColumns((table.data?.fields ?? all.data?.fields ?? []).map((f) => f.id), all.data?.records ?? table.data?.records ?? [], hints),
    [table.data, all.data, hints],
  )

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setPage(0)
    setQ(draft.trim())
  }

  const total = table.data?.total ?? 0
  const pages = Math.ceil(total / TABLE_PAGE)

  return (
    <>
      <Section title="Gráfico">
        {all.isPending ? (
          <Skeleton className="h-80" />
        ) : all.isError ? (
          <ErrorState error={all.error} onRetry={() => all.refetch()} />
        ) : (
          <>
            <ChartBuilder columns={columns} rows={all.data.records} />
            {all.data.total > all.data.records.length && (
              <p className="mt-1 text-xs text-muted">El gráfico usa las primeras {formatNumber(all.data.records.length)} de {formatNumber(all.data.total)} filas.</p>
            )}
          </>
        )}
      </Section>

      <Section
        title="Tabla"
        aside={
          <form onSubmit={submit} role="search" className="flex gap-2">
            <label className="sr-only" htmlFor="buscar-filas">
              Buscar en las filas
            </label>
            <input id="buscar-filas" type="search" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Buscar en las filas" className="rounded-md border border-line bg-surface px-2.5 py-1.5 text-sm" />
            <button type="submit" className="rounded-md border border-line px-3 text-sm hover:bg-accent-soft">
              Buscar
            </button>
          </form>
        }
      >
        {table.isPending ? (
          <Skeleton className="h-96" />
        ) : table.isError ? (
          <ErrorState error={table.error} onRetry={() => table.refetch()} />
        ) : table.data.records.length === 0 ? (
          <EmptyState title="Ninguna fila coincide con la búsqueda" />
        ) : (
          <>
            <DataTable columns={columns} rows={table.data.records} caption={resource.name} />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
              <span>
                Filas {formatNumber(page * TABLE_PAGE + 1)} a {formatNumber(Math.min((page + 1) * TABLE_PAGE, total))} de {formatNumber(total)}
              </span>
              <span className="flex gap-1">
                <button type="button" disabled={page === 0} onClick={() => setPage((p) => p - 1)} className="rounded-full px-3 py-1 enabled:hover:bg-accent-soft disabled:opacity-40">
                  Anterior
                </button>
                <button type="button" disabled={page + 1 >= pages} onClick={() => setPage((p) => p + 1)} className="rounded-full px-3 py-1 enabled:hover:bg-accent-soft disabled:opacity-40">
                  Siguiente
                </button>
              </span>
            </div>
          </>
        )}
      </Section>
    </>
  )
}

function CsvView({ resource }: { resource: Resource }) {
  const allowed = isGovHost(resource.url)
  const csv = useCsvPreview(resource.url, allowed)
  const columns = useMemo(() => (csv.data ? inferColumns(csv.data.fields, csv.data.rows) : []), [csv.data])
  const [shown, setShown] = useState(100)

  if (!allowed) {
    return (
      <Section title="Vista previa">
        <EmptyState title="Este archivo está alojado fuera de los dominios .gob.ar">
          <p>Por seguridad, solo previsualizamos archivos de sitios del Estado. Podés descargarlo y abrirlo en tu planilla de cálculo.</p>
        </EmptyState>
      </Section>
    )
  }
  if (csv.isPending)
    return (
      <Section title="Gráfico">
        <Skeleton className="h-80" />
        <p className="mt-2 text-sm text-muted">Descargando el archivo desde el sitio del organismo…</p>
      </Section>
    )
  if (csv.isError)
    return (
      <Section title="Vista previa">
        <EmptyState title="No se puede previsualizar este archivo">
          <p className="mx-auto max-w-[60ch]">{csv.error instanceof Error ? csv.error.message : 'No se pudo leer el archivo.'}</p>
          <a href={resource.url} target="_blank" rel="noreferrer" className="mt-4 inline-block rounded-full bg-primary px-4 py-1.5 text-sm font-semibold text-on-primary hover:bg-primary-hover">
            Descargar el archivo
          </a>
        </EmptyState>
      </Section>
    )

  const { rows, truncated } = csv.data
  return (
    <>
      <Section title="Gráfico">
        <ChartBuilder columns={columns} rows={rows} />
      </Section>
      <Section title="Tabla">
        <DataTable columns={columns} rows={rows.slice(0, shown)} caption={resource.name} />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
          <span>
            Mostrando {formatNumber(Math.min(shown, rows.length))} de {formatNumber(rows.length)} filas leídas
            {truncated ? ' (el archivo es más grande; descargalo para verlo completo)' : ''}.
          </span>
          {shown < rows.length && (
            <button type="button" onClick={() => setShown((s) => s + 200)} className="rounded-full px-3 py-1 text-link hover:bg-accent-soft">
              Mostrar más filas
            </button>
          )}
        </div>
      </Section>
    </>
  )
}

export default function ResourceView() {
  const { name = '', resourceId = '' } = useParams()
  const pkg = usePackage(name)

  if (pkg.isPending) return <PageSkeleton />
  if (pkg.isError)
    return (
      <div className="mx-auto max-w-6xl px-5 py-10">
        <ErrorState error={pkg.error} onRetry={() => pkg.refetch()} />
      </div>
    )

  const resource = pkg.data.resources.find((r) => r.id === resourceId)
  if (!resource)
    return (
      <div className="mx-auto max-w-6xl px-5 py-10">
        <EmptyState title="Este recurso ya no está en el dataset">
          <Link to={`/datasets/${name}`} className="text-link hover:underline">
            Volver al dataset
          </Link>
        </EmptyState>
      </div>
    )

  const others = pkg.data.resources.filter((r) => r.id !== resource.id && (r.datastore_active || isCsv(r)))
  const size = formatBytes(resource.size ?? resource.distribution_byteSize)

  return (
    <div className="mx-auto max-w-6xl px-5 py-8">
      <nav className="text-sm text-muted" aria-label="Ruta">
        <Link to={`/datasets/${name}`} className="hover:text-link">
          {pkg.data.title}
        </Link>
      </nav>
      <div className="mt-3 flex flex-wrap items-start gap-3">
        <h1 className="font-wide min-w-0 flex-1 text-3xl font-extrabold leading-tight">{resource.name}</h1>
        <FormatBadge format={resource.format} />
      </div>
      {resource.description && <p className="mt-3 max-w-[72ch] text-ink/85">{resource.description}</p>}
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <a href={resource.url} target="_blank" rel="noreferrer" className="rounded-full bg-primary px-4 py-1.5 text-sm font-semibold text-on-primary hover:bg-primary-hover">
          Descargar{size ? ` (${size})` : ''}
        </a>
        <CopyButton text={resourceApiUrl(resource)} label="Copiar URL de API" className="px-4 py-1.5 text-sm" />
      </div>

      {resource.datastore_active ? <DatastoreView key={resource.id} resource={resource} /> : isCsv(resource) ? <CsvView key={resource.id} resource={resource} /> : (
        <Section title="Vista previa">
          <EmptyState title={`No se puede previsualizar un archivo ${resource.format || 'de este tipo'}`}>Descargalo para abrirlo con el programa adecuado.</EmptyState>
        </Section>
      )}

      {others.length > 0 && (
        <Section title="Otros recursos de este dataset">
          <ul className="divide-y divide-line border-y border-line">
            {others.map((r) => (
              <li key={r.id}>
                <Link to={`/datasets/${name}/recursos/${r.id}`} className="flex items-center gap-3 py-3 hover:text-link">
                  <FormatBadge format={r.format} />
                  <span>{r.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </div>
  )
}
