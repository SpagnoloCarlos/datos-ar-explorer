import { Link } from 'react-router-dom'
import { ErrorState, Skeleton } from '../components/States.tsx'
import ThemeIcon from '../components/ThemeIcon.tsx'
import { useGroups } from '../hooks/queries.ts'
import { exploreLink } from '../hooks/useSearchState.ts'
import { pluralize } from '../lib/format.ts'

export default function Themes() {
  const { data, isPending, isError, error, refetch } = useGroups()
  const groups = (data ?? []).filter((g) => g.package_count > 0).sort((a, b) => b.package_count - a.package_count)
  const max = Math.max(1, ...groups.map((g) => g.package_count))

  return (
    <div className="mx-auto max-w-6xl px-5 py-8">
      <h1 className="font-wide text-3xl font-extrabold">Temas</h1>
      <p className="mt-2 max-w-[60ch] text-muted">El portal agrupa los datasets en grandes temas. Un mismo dataset puede estar en más de uno.</p>
      <div className="mt-8">
        {isPending ? (
          <Skeleton className="h-96" />
        ) : isError ? (
          <ErrorState error={error} onRetry={() => refetch()} />
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {groups.map((g) => (
              <li key={g.id}>
                <Link to={exploreLink({ tema: g.name })} className="group flex h-full flex-col rounded-xl bg-surface p-5 ring-1 ring-line hover:ring-link">
                  <span className="flex items-center gap-3">
                    <span className="grid size-10 place-items-center rounded-lg bg-accent-soft text-link">
                      <ThemeIcon src={g.image_display_url} className="size-6" />
                    </span>
                    <span className="font-wide text-lg font-bold leading-tight group-hover:text-link">{g.display_name}</span>
                  </span>
                  <span className="mt-4 flex items-center gap-2 text-sm text-muted">
                    <span className="h-1.5 rounded-full bg-[#257de0] dark:bg-[#338ced]" style={{ width: `${(g.package_count / max) * 60}%` }} aria-hidden />
                    {pluralize(g.package_count, 'dataset', 'datasets')}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
