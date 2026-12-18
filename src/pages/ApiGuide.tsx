import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { buildQuery, PUBLIC_API, searchPackages, searchParamsToCkan, type SearchParams } from '../api/ckan.ts'
import CopyButton from '../components/CopyButton.tsx'
import { ErrorState } from '../components/States.tsx'
import { formatNumber } from '../lib/format.ts'

/** URL pública de package_search equivalente a una búsqueda de la app. */
export function apiUrlFor(p: SearchParams) {
  return `${PUBLIC_API}/package_search${buildQuery(searchParamsToCkan({ ...p, facets: false }))}`
}

const ENDPOINTS = [
  { action: 'package_search', example: 'package_search?q=energia&rows=5', what: 'Busca datasets por texto y filtros (fq), con orden y paginación (rows, start).' },
  { action: 'package_show', example: 'package_show?id=indice-de-precios-al-consumidor-nacional-ipc-base-diciembre-2016', what: 'Todo el detalle de un dataset: descripción, organismo, recursos y sus enlaces.' },
  { action: 'organization_list', example: 'organization_list?all_fields=true', what: 'Los organismos que publican, con logo y cantidad de datasets.' },
  { action: 'group_list', example: 'group_list?all_fields=true', what: 'Los temas del portal (economía, salud, energía y otros).' },
  { action: 'tag_list', example: 'tag_list', what: 'Todas las etiquetas usadas en los datasets.' },
  { action: 'datastore_search', example: 'datastore_search?resource_id=2c69d98a-fcb1-59d0-9d08-4d5155170aab&limit=5', what: 'Filas de un recurso cargado en el almacén de datos, como JSON, con búsqueda y paginación.' },
  { action: 'status_show', example: 'status_show', what: 'Versión de CKAN y extensiones activas.' },
]

const SNIPPETS = (url: string) => ({
  JavaScript: `const res = await fetch('${url}')\nconst { result } = await res.json()\nconsole.log(result.count, result.results.map((d) => d.title))`,
  Python: `import requests\n\nr = requests.get('${url}')\nresult = r.json()['result']\nprint(result['count'], [d['title'] for d in result['results']])`,
  curl: `curl '${url}'`,
})

export default function ApiGuide() {
  const [sp] = useSearchParams()
  const [q, setQ] = useState(sp.get('q') ?? '')
  const [fq, setFq] = useState(sp.get('fq') ?? '')
  const [rows, setRows] = useState(5)
  const [sort, setSort] = useState('metadata_modified desc')
  const [lang, setLang] = useState<'JavaScript' | 'Python' | 'curl'>('JavaScript')
  const [state, setState] = useState<{ loading: boolean; error?: unknown; count?: number; titles?: string[] }>({ loading: false })

  const params: SearchParams = { q: q || undefined, fq: fq || undefined, rows, sort }
  const url = apiUrlFor(params)
  const snippet = SNIPPETS(url)[lang]

  const run = async () => {
    setState({ loading: true })
    try {
      const r = await searchPackages(params)
      setState({ loading: false, count: r.count, titles: r.results.map((d) => d.title) })
    } catch (error) {
      setState({ loading: false, error })
    }
  }

  const input = 'w-full rounded-md border border-line bg-surface px-2.5 py-1.5'

  return (
    <div className="mx-auto max-w-4xl px-5 py-8">
      <h1 className="font-wide text-3xl font-extrabold">Usar la API</h1>
      <div className="mt-3 max-w-[68ch] space-y-3 text-ink/90">
        <p>
          El portal funciona sobre CKAN 2.11, que expone una API pública en JSON. No necesita registro ni clave: alcanza con hacer pedidos GET a la dirección base.
        </p>
        <div className="flex flex-wrap items-center gap-2 rounded-lg bg-surface px-3 py-2 ring-1 ring-line">
          <code className="break-all text-sm">{PUBLIC_API}/</code>
          <CopyButton text={`${PUBLIC_API}/`} />
        </div>
        <p className="text-sm text-muted">
          Cada respuesta trae <code>success</code> y <code>result</code>. Desde un navegador en otro dominio no alcanza con <code>fetch</code>, porque no envía cabeceras CORS. Lo que sí funciona es JSONP: agregá <code>callback=nombreDeFuncion</code> a la URL y cargala como script, como hace esta app. Los ejemplos de abajo son para usar desde un servidor o la terminal, aunque el portal no responde a algunos servidores en la nube.
        </p>
      </div>

      <section className="mt-10" aria-labelledby="probador">
        <h2 id="probador" className="font-wide text-xl font-bold">
          Armá una búsqueda
        </h2>
        <div className="mt-4 grid gap-4 rounded-xl bg-surface p-5 ring-1 ring-line sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-muted">Texto (q)</span>
            <input className={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder="por ejemplo, exportaciones" />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-muted">Filtros (fq)</span>
            <input className={input} value={fq} onChange={(e) => setFq(e.target.value)} placeholder='groups:"salud" AND res_format:"CSV"' />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-muted">Cantidad (rows)</span>
            <input className={input} type="number" min={1} max={1000} value={rows} onChange={(e) => setRows(Math.min(1000, Math.max(1, Number(e.target.value) || 1)))} />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-muted">Orden (sort)</span>
            <select className={input} value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="metadata_modified desc">Actualizados recientemente</option>
              <option value="metadata_created desc">Publicados recientemente</option>
              <option value="score desc, metadata_modified desc">Relevancia</option>
              <option value="title_string asc">Nombre</option>
            </select>
          </label>
          <div className="sm:col-span-2">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex rounded-md border border-line p-0.5 text-sm" role="group" aria-label="Lenguaje del ejemplo">
                {(['JavaScript', 'Python', 'curl'] as const).map((l) => (
                  <button key={l} type="button" aria-pressed={lang === l} onClick={() => setLang(l)} className={`rounded px-3 py-1 ${lang === l ? 'bg-accent-soft font-semibold' : 'hover:bg-accent-soft/60'}`}>
                    {l}
                  </button>
                ))}
              </div>
              <CopyButton text={snippet} label="Copiar código" className="ml-auto" />
            </div>
            <pre className="mt-2 overflow-x-auto rounded-lg bg-tinta p-4 text-sm leading-relaxed text-white/90">
              <code>{snippet}</code>
            </pre>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={run} disabled={state.loading} className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-on-primary enabled:hover:bg-primary-hover disabled:opacity-60">
                {state.loading ? 'Consultando…' : 'Probar ahora'}
              </button>
              <a href={url} target="_blank" rel="noreferrer" className="rounded-full border border-line px-5 py-2 text-sm hover:bg-accent-soft">
                Abrir el JSON
              </a>
            </div>
            <div aria-live="polite" className="mt-4">
              {state.error ? <ErrorState error={state.error} /> : null}
              {state.count !== undefined && (
                <div className="text-sm">
                  <p>
                    La API encontró <strong>{formatNumber(state.count)}</strong> datasets. Primeros resultados:
                  </p>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-ink/85">
                    {state.titles?.map((t) => (
                      <li key={t}>{t}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="mt-12" aria-labelledby="endpoints">
        <h2 id="endpoints" className="font-wide text-xl font-bold">
          Acciones más útiles
        </h2>
        <ul className="mt-4 divide-y divide-line border-y border-line">
          {ENDPOINTS.map((e) => (
            <li key={e.action} className="py-4">
              <p className="font-semibold">
                <code>{e.action}</code>
              </p>
              <p className="mt-1 text-sm text-ink/85">{e.what}</p>
              <a href={`${PUBLIC_API}/${e.example}`} target="_blank" rel="noreferrer" className="mt-1 block break-all text-sm text-link hover:underline">
                {`${PUBLIC_API}/${e.example}`}
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-muted">
          La referencia completa está en la{' '}
          <a className="text-link underline" href="https://docs.ckan.org/en/2.11/api/index.html" target="_blank" rel="noreferrer">
            documentación de la API de CKAN
          </a>
          .
        </p>
      </section>
    </div>
  )
}
