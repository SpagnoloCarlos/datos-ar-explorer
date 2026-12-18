import { defineConfig, type Plugin, type ProxyOptions } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fetchCsv } from './server/csvProxy.ts'

// Expone /csv-proxy?url=... en dev y preview, igual que la función de Vercel.
function csvProxy(): Plugin {
  const handler = async (req: import('node:http').IncomingMessage, res: import('node:http').ServerResponse, next: () => void) => {
    if (!req.url?.startsWith('/csv-proxy')) return next()
    const url = new URL(req.url, 'http://localhost').searchParams.get('url')
    const result = await fetchCsv(url)
    if (!result.ok) {
      res.statusCode = result.status
      res.setHeader('content-type', 'application/json; charset=utf-8')
      res.end(JSON.stringify({ error: result.error }))
      return
    }
    res.setHeader('content-type', result.contentType)
    res.setHeader('x-truncated', String(result.truncated))
    res.end(result.body)
  }
  return {
    name: 'csv-proxy',
    configureServer: (server) => void server.middlewares.use(handler),
    configurePreviewServer: (server) => void server.middlewares.use(handler),
  }
}

const KEEP_HEADERS = new Set(['host', 'accept-encoding', 'connection'])

const ckanProxy: Record<string, ProxyOptions> = {
  '/ckan': {
    target: 'https://datos.gob.ar',
    changeOrigin: true,
    rewrite: (path: string) => path.replace(/^\/ckan/, '/api/3/action'),
    // El portal está detrás de Cloudflare: reenviar cookies de localhost, Referer, Origin
    // o cabeceras sec-* del navegador puede terminar en 403. Se manda un pedido limpio.
    configure: (proxy) => {
      proxy.on('proxyReq', (proxyReq) => {
        for (const name of proxyReq.getHeaderNames()) {
          if (!KEEP_HEADERS.has(name)) proxyReq.removeHeader(name)
        }
        proxyReq.setHeader('accept', 'application/json')
        proxyReq.setHeader('user-agent', 'datos-ar-explorer (dev proxy)')
      })
    },
  },
}

export default defineConfig({
  plugins: [react(), tailwindcss(), csvProxy()],
  server: { proxy: ckanProxy },
  preview: { proxy: ckanProxy },
})
