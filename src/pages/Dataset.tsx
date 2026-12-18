import { Link, useParams } from 'react-router-dom'
import { PORTAL, PUBLIC_API } from '../api/ckan.ts'
import type { Package, Resource } from '../api/types.ts'
import CopyButton from '../components/CopyButton.tsx'
import FormatBadge from '../components/FormatBadge.tsx'
import OrgLogo from '../components/OrgLogo.tsx'
import RichText from '../components/RichText.tsx'
import ThemeIcon from '../components/ThemeIcon.tsx'
import { ErrorState, PageSkeleton } from '../components/States.tsx'
import { usePackage } from '../hooks/queries.ts'
import { exploreLink } from '../hooks/useSearchState.ts'
import { formatBytes, formatDate, formatPeriodicity, formatRelative } from '../lib/format.ts'
import { orgImageUrl } from '../lib/org.ts'
import { isPreviewable, resourceApiUrl } from '../lib/resources.ts'

function Meta({ label, children }: { label: string; children: React.ReactNode }) {
  if (!children) return null
  return (
    <div className="py-2.5">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-0.5">{children}</dd>
    </div>
  )
}

function ResourceItem({ pkg, r }: { pkg: Package; r: Resource }) {
  const size = formatBytes(r.size ?? r.distribution_byteSize)
  const preview = isPreviewable(r)
  return (
    <li className="py-5">
      <div className="flex flex-wrap items-start gap-x-3 gap-y-1">
        <FormatBadge format={r.format} />
        <h3 className="min-w-0 flex-1 font-semibold leading-snug">
          {preview ? (
            <Link to={`/datasets/${pkg.name}/recursos/${r.id}`} className="hover:text-link">
              {r.name || 'Recurso sin nombre'}
            </Link>
          ) : (
            r.name || 'Recurso sin nombre'
          )}
        </h3>
      </div>
      {r.description && <p className="mt-1.5 max-w-[72ch] text-sm text-ink/80">{r.description}</p>}
      <p className="mt-1.5 text-xs text-muted">
        {[size, r.last_modified ? `Modificado ${formatRelative(r.last_modified)}` : null, r.datastore_active ? 'Consultable por API de datos' : null].filter(Boolean).join('. ')}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {preview && (
          <Link
            to={`/datasets/${pkg.name}/recursos/${r.id}`}
            className="rounded-full bg-primary px-4 py-1.5 text-sm font-semibold text-on-primary hover:bg-primary-hover"
          >
            Ver tabla y gráfico
          </Link>
        )}
        <a href={r.url} target="_blank" rel="noreferrer" className="rounded-full border border-line px-4 py-1.5 text-sm hover:bg-accent-soft">
          Descargar
        </a>
        <CopyButton text={resourceApiUrl(r)} label="Copiar URL de API" className="px-4 py-1.5 text-sm" />
      </div>
    </li>
  )
}

export default function DatasetPage() {
  const { name = '' } = useParams()
  const { data: pkg, isPending, isError, error, refetch } = usePackage(name)

  if (isPending) return <PageSkeleton />
  if (isError)
    return (
      <div className="mx-auto max-w-6xl px-5 py-10">
        <ErrorState error={error} onRetry={() => refetch()} />
      </div>
    )

  const periodicity = formatPeriodicity(pkg.dataset_accrualPeriodicity)
  const previewable = pkg.resources.filter(isPreviewable).length

  return (
    <div className="mx-auto max-w-6xl px-5 py-8">
      <nav className="text-sm text-muted" aria-label="Ruta">
        <Link to="/datasets" className="hover:text-link">
          Datasets
        </Link>
        {pkg.organization && (
          <>
            {' / '}
            <Link to={exploreLink({ organismo: pkg.organization.name })} className="hover:text-link">
              {pkg.organization.title}
            </Link>
          </>
        )}
      </nav>
      <h1 className="font-wide mt-3 max-w-[30ch] text-3xl font-extrabold leading-tight sm:text-4xl">{pkg.title}</h1>
      {pkg.groups.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-2">
          {pkg.groups.map((g) => (
            <li key={g.name}>
              <Link to={exploreLink({ tema: g.name })} className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-3 py-1 text-sm hover:ring-1 hover:ring-link">
                <ThemeIcon src={g.image_display_url} />
                {g.display_name}
              </Link>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div>
          <RichText text={pkg.notes} className="max-w-[72ch] text-[1.05rem] leading-relaxed" />

          <section className="mt-10" aria-labelledby="recursos">
            <h2 id="recursos" className="font-wide text-xl font-bold">
              {pkg.resources.length} {pkg.resources.length === 1 ? 'recurso' : 'recursos'}
            </h2>
            {previewable > 0 && <p className="mt-1 text-sm text-muted">{previewable === 1 ? 'Uno se puede' : `${previewable} se pueden`} ver como tabla y graficar acá mismo.</p>}
            <ul className="mt-2 divide-y divide-line border-y border-line">
              {pkg.resources.map((r) => (
                <ResourceItem key={r.id} pkg={pkg} r={r} />
              ))}
            </ul>
          </section>
        </div>

        <aside className="lg:border-l lg:border-line lg:pl-8">
          <dl className="divide-y divide-line">
            {pkg.organization && (
              <Meta label="Publica">
                <Link to={exploreLink({ organismo: pkg.organization.name })} className="group mt-1 flex items-center gap-3">
                  <OrgLogo key={pkg.organization.name} src={orgImageUrl(pkg.organization.image_url)} className="size-11" />
                  <span className="leading-snug group-hover:text-link">{pkg.organization.title}</span>
                </Link>
              </Meta>
            )}
            {pkg.dataset_publisher_name && pkg.dataset_publisher_name !== pkg.organization?.title && <Meta label="Área responsable">{pkg.dataset_publisher_name}</Meta>}
            <Meta label="Frecuencia de actualización">{periodicity}</Meta>
            <Meta label="Última modificación">{formatDate(pkg.metadata_modified)}</Meta>
            <Meta label="Publicado">{formatDate(pkg.dataset_issued ?? pkg.metadata_created)}</Meta>
            <Meta label="Licencia">{pkg.license_title}</Meta>
            {pkg.tags.length > 0 && (
              <Meta label="Etiquetas">
                <ul className="mt-1 flex flex-wrap gap-1.5">
                  {pkg.tags.map((t) => (
                    <li key={t.name}>
                      <Link to={exploreLink({ etiqueta: t.name })} className="rounded border border-line px-1.5 py-0.5 text-xs hover:border-link hover:text-link">
                        {t.display_name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </Meta>
            )}
          </dl>
          <div className="mt-6 space-y-2 text-sm">
            <a href={`${PORTAL}/dataset/${pkg.name}`} target="_blank" rel="noreferrer" className="block text-link hover:underline">
              Ver en datos.gob.ar
            </a>
            {pkg.dataset_landingPage && (
              <a href={pkg.dataset_landingPage} target="_blank" rel="noreferrer" className="block text-link hover:underline">
                Página del organismo
              </a>
            )}
            <div className="flex items-center gap-2 pt-2">
              <CopyButton text={`${PUBLIC_API}/package_show?id=${pkg.name}`} label="Copiar URL de API del dataset" />
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
