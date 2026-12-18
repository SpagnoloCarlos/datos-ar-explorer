import type { Column, Row } from '../lib/columns.ts'
import { prettyColumn, toNumber } from '../lib/columns.ts'

const nf = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 4 })

const YEAR_COL = /(^|_)(a[nñ]o|anio|year)(_|$)/i

function cell(v: unknown, kind: Column['kind'], id: string) {
  if (v === null || v === undefined || v === '') return <span className="text-muted">sin dato</span>
  if (kind === 'number' && !YEAR_COL.test(id)) {
    const n = toNumber(v)
    return n === null ? String(v) : nf.format(n)
  }
  return String(v)
}

export default function DataTable({ columns, rows, caption }: { columns: Column[]; rows: Row[]; caption: string }) {
  return (
    <div className="max-h-[32rem] overflow-auto rounded-xl ring-1 ring-line">
      <table className="w-full border-collapse bg-surface text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="sticky top-0 z-10 bg-surface shadow-[inset_0_-1px_0_var(--color-line)]">
          <tr>
            {columns.map((c) => (
              <th key={c.id} scope="col" className={`whitespace-nowrap px-3 py-2.5 font-semibold ${c.kind === 'number' ? 'text-right' : 'text-left'}`} title={c.id}>
                {prettyColumn(c.id)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-t border-line/70 hover:bg-accent-soft/60">
              {columns.map((c) => (
                <td key={c.id} className={`max-w-[28rem] truncate px-3 py-2 ${c.kind === 'number' ? 'text-right tabular-nums' : ''}`}>
                  {cell(r[c.id], c.kind, c.id)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
