import { useMemo, useState } from 'react'
import type { FacetItem } from '../api/types.ts'
import { formatNumber } from '../lib/format.ts'

interface Props {
  title: string
  items: FacetItem[]
  selected: string[]
  onToggle: (name: string) => void
  initialVisible?: number
  searchable?: boolean
}

export default function FacetFilter({ title, items, selected, onToggle, initialVisible = 6, searchable = false }: Props) {
  const [expanded, setExpanded] = useState(false)
  const [filter, setFilter] = useState('')

  const sorted = useMemo(() => {
    const f = filter.trim().toLowerCase()
    return [...items]
      .filter((i) => !f || i.display_name.toLowerCase().includes(f))
      .sort((a, b) => Number(selected.includes(b.name)) - Number(selected.includes(a.name)) || b.count - a.count)
  }, [items, selected, filter])

  if (items.length === 0) return null
  const visible = expanded || filter ? sorted : sorted.slice(0, initialVisible)

  return (
    <fieldset className="border-b border-line pb-5">
      <legend className="mb-2 font-semibold">{title}</legend>
      {searchable && items.length > initialVisible && (
        <input
          type="search"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder={`Filtrar ${title.toLowerCase()}`}
          aria-label={`Filtrar ${title.toLowerCase()}`}
          className="mb-2 w-full rounded-md border border-line bg-surface px-2.5 py-1.5 text-sm placeholder:text-muted"
        />
      )}
      <ul className="space-y-0.5">
        {visible.map((i) => {
          const checked = selected.includes(i.name)
          return (
            <li key={i.name}>
              <label className={`flex cursor-pointer items-start gap-2 rounded-md px-1.5 py-1 text-sm hover:bg-accent-soft ${checked ? 'font-semibold' : ''}`}>
                <input type="checkbox" checked={checked} onChange={() => onToggle(i.name)} className="mt-0.5 accent-[var(--color-link)]" />
                <span className="flex-1 leading-snug">{i.display_name}</span>
                <span className="tabular-nums text-muted">{formatNumber(i.count)}</span>
              </label>
            </li>
          )
        })}
      </ul>
      {!filter && sorted.length > initialVisible && (
        <button type="button" onClick={() => setExpanded((e) => !e)} className="mt-2 px-1.5 text-sm text-link hover:underline">
          {expanded ? 'Mostrar menos' : `Ver los ${sorted.length}`}
        </button>
      )}
    </fieldset>
  )
}
