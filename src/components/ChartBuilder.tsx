import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useVizColors } from '../hooks/useVizColors.ts'
import { prettyColumn, splitCandidates, suggestChart, toDate, toNumber, type Column, type Row } from '../lib/columns.ts'

const MAX_SERIES = 4
const MAX_CATEGORIES = 40

type Kind = 'line' | 'bar'
type Agg = 'sum' | 'avg' | 'none'

const compact = new Intl.NumberFormat('es-AR', { notation: 'compact', maximumFractionDigits: 1 })
const full = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 })
const monthYear = (v: unknown) => {
  const t = toDate(v)
  return t === null ? String(v) : new Date(t).toLocaleDateString('es-AR', { month: 'short', year: 'numeric' })
}

interface Props {
  columns: Column[]
  rows: Row[]
}

export default function ChartBuilder({ columns, rows }: Props) {
  const colors = useVizColors()
  const SERIES = colors.series
  const suggestion = useMemo(() => suggestChart(columns), [columns])
  const numeric = columns.filter((c) => c.kind === 'number')
  const [x, setX] = useState(suggestion?.x ?? columns[0]?.id ?? '')
  const [ys, setYs] = useState<string[]>(suggestion?.y ?? [])
  const xCol = columns.find((c) => c.id === x)
  const timeLike = xCol?.kind === 'date' || (xCol?.kind === 'number' && /a[nñ]o|anio|year/i.test(x))
  const [kind, setKind] = useState<Kind>(timeLike ? 'line' : 'bar')
  const [agg, setAgg] = useState<Agg>('sum')
  const splitOptions = useMemo(() => splitCandidates(columns, rows), [columns, rows])
  // Si hay una sola medida y una columna de categorías (formato largo), se separa por ella de entrada.
  const [split, setSplit] = useState<string>(() =>
    suggestion && suggestion.y.length === 1 ? (splitCandidates(columns, rows).find((c) => c !== suggestion.x) ?? '') : '',
  )
  const activeSplit = split && split !== x ? split : ''
  // Con una columna de separación se grafica un solo valor, una serie por categoría.
  const measures = useMemo(() => (activeSplit ? ys.slice(0, 1) : ys), [activeSplit, ys])

  const { data, seriesKeys, categories, truncated, needsAgg, hiddenSeries } = useMemo(() => {
    const empty = { data: [], seriesKeys: [] as string[], categories: 0, truncated: false, needsAgg: false, hiddenSeries: 0 }
    if (!xCol || measures.length === 0) return empty

    // Define las series: una por columna elegida o, si hay separación, una por categoría.
    let seriesKeys: string[]
    let hiddenSeries = 0
    if (activeSplit) {
      const counts = new Map<string, number>()
      for (const r of rows) {
        const v = r[activeSplit]
        if (v !== null && v !== undefined && v !== '') counts.set(String(v), (counts.get(String(v)) ?? 0) + 1)
      }
      const all = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([k]) => k)
      seriesKeys = all.slice(0, MAX_SERIES)
      hiddenSeries = all.length - seriesKeys.length
    } else {
      seriesKeys = measures
    }
    const valueOf = (r: Row, i: number): number | null => {
      if (activeSplit) return String(r[activeSplit]) === seriesKeys[i] ? toNumber(r[measures[0]]) : null
      return toNumber(r[seriesKeys[i]])
    }

    // Agrupa por X: si hay varias filas por valor de X, se suman o promedian.
    const groups = new Map<string, { sort: number | string; sums: number[]; counts: number[] }>()
    for (const r of rows) {
      const raw = r[x]
      if (raw === null || raw === undefined || raw === '') continue
      const key = String(raw)
      let g = groups.get(key)
      if (!g) {
        const sort = xCol.kind === 'date' ? (toDate(raw) ?? key) : xCol.kind === 'number' ? (toNumber(raw) ?? key) : key
        g = { sort, sums: seriesKeys.map(() => 0), counts: seriesKeys.map(() => 0) }
        groups.set(key, g)
      }
      seriesKeys.forEach((_, i) => {
        const n = valueOf(r, i)
        if (n !== null) {
          g!.sums[i] += n
          g!.counts[i] += 1
        }
      })
    }
    const numericX = xCol.kind === 'number'
    const needsAgg = [...groups.values()].some((g) => g.counts.some((c) => c > 1))
    let entries = [...groups.entries()]
    if (xCol.kind === 'text') {
      entries.sort((a, b) => b[1].sums[0] - a[1].sums[0])
    } else {
      entries.sort((a, b) => (a[1].sort < b[1].sort ? -1 : a[1].sort > b[1].sort ? 1 : 0))
    }
    const truncated = xCol.kind === 'text' && entries.length > MAX_CATEGORIES
    if (truncated) entries = entries.slice(0, MAX_CATEGORIES)
    const data = entries.map(([key, g]) => {
      const point: Record<string, string | number | null> = { x: numericX && typeof g.sort === 'number' ? g.sort : key }
      seriesKeys.forEach((_, i) => {
        point[`s${i}`] = g.counts[i] === 0 ? null : agg === 'avg' ? g.sums[i] / g.counts[i] : g.sums[i]
      })
      return point
    })
    return { data, seriesKeys, categories: groups.size, truncated, needsAgg, hiddenSeries }
  }, [rows, x, xCol, measures, activeSplit, agg])

  const seriesName = (i: number) => (activeSplit ? seriesKeys[i] : prettyColumn(seriesKeys[i]))

  if (numeric.length === 0) {
    return <p className="text-sm text-muted">Este recurso no tiene columnas numéricas para graficar. Podés consultarlo en la tabla.</p>
  }

  const toggleY = (id: string) =>
    setYs((cur) => (cur.includes(id) ? cur.filter((c) => c !== id) : cur.length >= MAX_SERIES ? cur : [...cur, id]))

  const Chart = kind === 'line' ? LineChart : BarChart
  const select = 'rounded-md border border-line bg-surface px-2 py-1.5 text-sm'

  return (
    <div>
      <div className="flex flex-wrap items-end gap-4">
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-muted">Eje horizontal</span>
          <select className={select} value={x} onChange={(e) => setX(e.target.value)}>
            {columns.map((c) => (
              <option key={c.id} value={c.id}>
                {prettyColumn(c.id)}
              </option>
            ))}
          </select>
        </label>
        <div className="flex flex-col gap-1 text-sm">
          <span className="text-muted">Tipo</span>
          <div className="flex rounded-md border border-line p-0.5" role="group" aria-label="Tipo de gráfico">
            {(['line', 'bar'] as const).map((k) => (
              <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className={`rounded px-3 py-1 ${kind === k ? 'bg-accent-soft font-semibold' : 'hover:bg-accent-soft/60'}`}>
                {k === 'line' ? 'Líneas' : 'Barras'}
              </button>
            ))}
          </div>
        </div>
        {splitOptions.length > 0 && (
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-muted">Separar por</span>
            <select className={select} value={activeSplit} onChange={(e) => setSplit(e.target.value)}>
              <option value="">No separar</option>
              {splitOptions
                .filter((c) => c !== x)
                .map((c) => (
                  <option key={c} value={c}>
                    {prettyColumn(c)}
                  </option>
                ))}
            </select>
          </label>
        )}
        {needsAgg && (
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-muted">Filas repetidas</span>
            <select className={select} value={agg} onChange={(e) => setAgg(e.target.value as Agg)}>
              <option value="sum">Sumar</option>
              <option value="avg">Promediar</option>
            </select>
          </label>
        )}
      </div>

      <fieldset className="mt-4">
        <legend className="text-sm text-muted">{activeSplit ? 'Valor a graficar' : `Valores a graficar (hasta ${MAX_SERIES})`}</legend>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {numeric
            .filter((c) => c.id !== x)
            .map((c) => {
              const idx = measures.indexOf(c.id)
              const on = idx >= 0
              return (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => (activeSplit ? setYs([c.id]) : toggleY(c.id))}
                  disabled={!activeSplit && !on && ys.length >= MAX_SERIES}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm disabled:opacity-40 ${on ? 'border-ink/40 bg-accent-soft' : 'border-line enabled:hover:border-link enabled:hover:bg-accent-soft/60'}`}
                >
                  {on && !activeSplit && <span className="size-2.5 rounded-full" style={{ background: SERIES[idx] }} aria-hidden />}
                  {prettyColumn(c.id)}
                </button>
              )
            })}
        </div>
      </fieldset>

      {measures.length === 0 ? (
        <p className="mt-6 text-sm text-muted">Elegí al menos un valor para ver el gráfico.</p>
      ) : (
        <>
          <div className="mt-6 h-[22rem] w-full" role="img" aria-label={`Gráfico de ${measures.map(prettyColumn).join(', ')} según ${prettyColumn(x)}${activeSplit ? `, separado por ${prettyColumn(activeSplit)}` : ''}`}>
            <ResponsiveContainer width="100%" height="100%">
              <Chart data={data} margin={{ top: 8, right: 16, bottom: 8, left: 4 }}>
                <CartesianGrid stroke={colors.grid} vertical={false} />
                <XAxis
                  dataKey="x"
                  type={xCol?.kind === 'number' ? 'number' : 'category'}
                  domain={xCol?.kind === 'number' ? ['dataMin', 'dataMax'] : undefined}
                  allowDecimals={false}
                  tickFormatter={
                    xCol?.kind === 'number'
                      ? (v: number) => (/a[nñ]o|anio|year/i.test(x) ? String(v) : compact.format(v))
                      : xCol?.kind === 'date'
                        ? monthYear
                        : undefined
                  }
                  tick={{ fill: colors.tick, fontSize: 12 }} stroke={colors.axis} tickLine={false} minTickGap={16} />
                <YAxis tick={{ fill: colors.tick, fontSize: 12 }} stroke={colors.axis} axisLine={false} tickLine={false} tickFormatter={(v: number) => compact.format(v)} width={56} />
                <Tooltip
                  formatter={(v, name) => [typeof v === 'number' ? full.format(v) : String(v), String(name)]}
                  contentStyle={{ background: 'var(--color-surface)', border: '1px solid var(--color-line)', borderRadius: 8, color: 'var(--color-ink)' }}
                  labelStyle={{ fontWeight: 600 }}
                  labelFormatter={(l) => (xCol?.kind === 'date' ? monthYear(l) : String(l))}
                  cursor={kind === 'line' ? { stroke: colors.axis } : { fill: colors.grid, fillOpacity: 0.5 }}
                />
                {seriesKeys.length > 1 && <Legend formatter={(v: string) => <span style={{ color: 'var(--color-ink)' }}>{v}</span>} />}
                {seriesKeys.map((k, i) =>
                  kind === 'line' ? (
                    <Line key={k} type="linear" dataKey={`s${i}`} name={seriesName(i)} stroke={SERIES[i]} strokeWidth={2} dot={data.length <= 40 ? { r: 3 } : false} activeDot={{ r: 5, stroke: colors.surface, strokeWidth: 2 }} connectNulls />
                  ) : (
                    <Bar key={k} dataKey={`s${i}`} name={seriesName(i)} fill={SERIES[i]} radius={[4, 4, 0, 0]} maxBarSize={48} />
                  ),
                )}
              </Chart>
            </ResponsiveContainer>
          </div>
          <p className="mt-2 text-xs text-muted">
            {needsAgg ? `Valores ${agg === 'avg' ? 'promediados' : 'sumados'} por ${prettyColumn(x).toLowerCase()}. ` : ''}
            {truncated ? `Se muestran las ${MAX_CATEGORIES} categorías con mayor valor de ${categories}. ` : ''}
            {hiddenSeries > 0 ? `Se muestran las ${MAX_SERIES} categorías más frecuentes de ${prettyColumn(activeSplit).toLowerCase()}; hay ${hiddenSeries} más.` : ''}
          </p>
        </>
      )}
    </div>
  )
}
