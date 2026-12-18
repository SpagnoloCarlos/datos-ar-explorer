import { Link } from 'react-router-dom'
import type { Package } from '../api/types.ts'
import { formatRelative, normalizeFormat, plainText } from '../lib/format.ts'
import FormatBadge from './FormatBadge.tsx'

export default function DatasetCard({ pkg }: { pkg: Package }) {
  const formats = [...new Set(pkg.resources.map((r) => normalizeFormat(r.format)))].slice(0, 5)
  const summary = plainText(pkg.notes)
  return (
    <article className="group relative border-b border-line py-5 first:pt-0">
      <h3 className="text-lg font-semibold leading-snug">
        <Link to={`/datasets/${pkg.name}`} className="after:absolute after:inset-0 group-hover:text-link">
          {pkg.title}
        </Link>
      </h3>
      {pkg.organization && <p className="mt-0.5 text-sm text-muted">{pkg.organization.title}</p>}
      {summary && <p className="mt-2 line-clamp-2 max-w-[70ch] text-[0.95rem] text-ink/85">{summary}</p>}
      <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs text-muted">
        {formats.map((f) => (
          <FormatBadge key={f} format={f} />
        ))}
        <span className="ml-1">
          {pkg.num_resources} {pkg.num_resources === 1 ? 'recurso' : 'recursos'}, actualizado {formatRelative(pkg.metadata_modified)}
        </span>
      </div>
    </article>
  )
}
