import { Link } from 'react-router-dom'
import type { Group } from '../api/types.ts'
import { exploreLink } from '../hooks/useSearchState.ts'
import { formatNumber } from '../lib/format.ts'

// Rampa secuencial de un solo tono (azul) en pasos ordinales: el tema más grande, el más oscuro.
const RAMP = ['#0e3d7e', '#1757ac', '#2370cd', '#338ced', '#519ced', '#6aabf1', '#84b9f3']

/**
 * Franja del catálogo: cada tema ocupa un ancho proporcional a su cantidad de datasets.
 * Es el elemento central del inicio y lleva directo a Explorar filtrado.
 */
export default function CatalogStrip({ groups }: { groups: Group[] }) {
  const sorted = groups.filter((g) => g.package_count > 0).sort((a, b) => b.package_count - a.package_count)
  const total = sorted.reduce((s, g) => s + g.package_count, 0)
  if (total === 0) return null
  const items = sorted.map((g, i) => {
    const pct = (g.package_count / total) * 100
    return { ...g, pct, color: RAMP[Math.min(i, RAMP.length - 1)], light: i >= 4, labelled: pct > 9 }
  })

  return (
    <figure>
      <div className="strip-grow flex h-16 w-full gap-[2px] overflow-hidden rounded-lg sm:h-20" role="list" aria-label="Datasets por tema">
        {items.map(({ pct, color, light, labelled, ...g }) => {
          return (
            <Link
              role="listitem"
              key={g.name}
              to={exploreLink({ tema: g.name })}
              style={{ width: `${pct}%`, background: color }}
              className="group relative flex min-w-[6px] items-end p-2 outline-offset-[-3px] transition-[filter] hover:brightness-110 focus-visible:brightness-110"
              title={`${g.display_name}: ${formatNumber(g.package_count)} datasets`}
              aria-label={`${g.display_name}: ${formatNumber(g.package_count)} datasets`}
            >
              {labelled && (
                <span className={`font-narrow text-left text-xs font-semibold leading-tight sm:text-sm ${light ? 'text-tinta' : 'text-white'}`}>
                  {g.display_name}
                  <span className="block font-normal tabular-nums opacity-80">{formatNumber(g.package_count)}</span>
                </span>
              )}
            </Link>
          )
        })}
      </div>
      <figcaption className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
        <span>Más temas, en orden de tamaño:</span>
        {items
          .filter((g) => !g.labelled)
          .map((g) => (
            <Link key={g.name} to={exploreLink({ tema: g.name })} className="inline-flex items-center gap-1 text-ink hover:text-link">
              {g.display_name} <span className="tabular-nums text-muted">{formatNumber(g.package_count)}</span>
            </Link>
          ))}
      </figcaption>
    </figure>
  )
}
