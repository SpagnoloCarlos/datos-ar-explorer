interface Props {
  page: number
  total: number
  pageSize: number
  onChange: (page: number) => void
}

export default function Pagination({ page, total, pageSize, onChange }: Props) {
  const pages = Math.max(1, Math.ceil(total / pageSize))
  if (pages <= 1) return null

  const window = new Set([1, pages, page - 1, page, page + 1].filter((p) => p >= 1 && p <= pages))
  const list = [...window].sort((a, b) => a - b)

  const btn = 'min-w-9 rounded-full px-3 py-1.5 text-sm tabular-nums'
  return (
    <nav className="mt-8 flex flex-wrap items-center justify-center gap-1" aria-label="Paginación">
      <button type="button" className={`${btn} enabled:hover:bg-accent-soft disabled:opacity-40`} disabled={page <= 1} onClick={() => onChange(page - 1)}>
        Anterior
      </button>
      {list.map((p, i) => (
        <span key={p} className="flex items-center">
          {i > 0 && p - list[i - 1] > 1 && <span className="px-1 text-muted">…</span>}
          <button
            type="button"
            onClick={() => onChange(p)}
            aria-current={p === page ? 'page' : undefined}
            className={`${btn} ${p === page ? 'bg-primary font-semibold text-on-primary' : 'hover:bg-accent-soft'}`}
          >
            {p}
          </button>
        </span>
      ))}
      <button type="button" className={`${btn} enabled:hover:bg-accent-soft disabled:opacity-40`} disabled={page >= pages} onClick={() => onChange(page + 1)}>
        Siguiente
      </button>
    </nav>
  )
}
