import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fetchCsv } from './server/csvProxy.js'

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

export default defineConfig({
  plugins: [react(), tailwindcss(), csvProxy()],
})
