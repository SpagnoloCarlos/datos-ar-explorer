// Función de Vercel (runtime Node, firma Web estándar).
import { fetchCsv, toResponse } from '../server/csvProxy.ts'

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url).searchParams.get('url')
  return toResponse(await fetchCsv(url))
}
