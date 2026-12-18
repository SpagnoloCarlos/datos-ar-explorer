import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="mx-auto max-w-6xl px-5 py-20">
      <h1 className="font-wide text-3xl font-extrabold">Esta página no existe</h1>
      <p className="mt-3 text-muted">Puede que el enlace esté mal escrito o que el dataset haya cambiado de nombre.</p>
      <Link to="/datasets" className="mt-6 inline-block rounded-full bg-primary px-5 py-2 font-semibold text-on-primary hover:bg-primary-hover">
        Buscar datasets
      </Link>
    </div>
  )
}
