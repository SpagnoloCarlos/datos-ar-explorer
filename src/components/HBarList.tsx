import { Link } from 'react-router-dom'
import { formatNumber } from '../lib/format.ts'

export interface BarItem {
  key: string
  label: string
  value: number
  to: string
}

/** Barras horizontales de una sola serie, con etiqueta directa del valor. */
export default function HBarList({ items, unit }: { items: BarItem[]; unit: string }) {
  const max = Math.max(1, ...items.map((i) => i.value))
  return (
    <ul className="space-y-1">
      {items.map((i) => (
        <li key={i.key}>
          <Link
            to={i.to}
            className="group grid grid-cols-[minmax(0,1fr)] gap-1 rounded-md px-2 py-1.5 hover:bg-accent-soft sm:grid-cols-[minmax(0,19rem)_minmax(0,1fr)] sm:items-center sm:gap-3"
            title={`${i.label}: ${formatNumber(i.value)} ${unit}`}
          >
            <span className="truncate text-sm group-hover:text-link">{i.label}</span>
            <span className="flex items-center gap-2">
              <span className="h-3 rounded-r-[4px] bg-[#257de0] dark:bg-[#338ced]" style={{ width: `${(i.value / max) * 100}%` }} aria-hidden />
              <span className="text-sm tabular-nums text-muted">{formatNumber(i.value)}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
