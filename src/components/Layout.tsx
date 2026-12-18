import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { PORTAL } from '../api/ckan.ts'

const NAV = [
  { to: '/datasets', label: 'Explorar' },
  { to: '/temas', label: 'Temas' },
  { to: '/organismos', label: 'Organismos' },
  { to: '/api', label: 'Usar la API' },
]

function ThemeToggle() {
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme === 'dark')
  useEffect(() => {
    if (!document.documentElement.dataset.theme) {
      setDark(window.matchMedia('(prefers-color-scheme: dark)').matches)
    }
  }, [])
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    try {
      localStorage.setItem('tema-color', dark ? 'dark' : 'light')
    } catch {
      /* almacenamiento no disponible */
    }
  }, [dark])
  return (
    <button
      type="button"
      onClick={() => setDark((d) => !d)}
      className="grid size-9 place-items-center rounded-full text-white/80 hover:bg-white/10 hover:text-white"
      aria-label={dark ? 'Usar modo claro' : 'Usar modo oscuro'}
      title={dark ? 'Modo claro' : 'Modo oscuro'}
    >
      {dark ? (
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
        </svg>
      )}
    </button>
  )
}

export default function Layout() {
  const { pathname, search } = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  // El menú móvil se cierra al navegar, con Escape o si la pantalla pasa a escritorio.
  useEffect(() => {
    setMenuOpen(false)
  }, [pathname, search])
  useEffect(() => {
    if (!menuOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false)
    }
    const mq = window.matchMedia('(min-width: 48rem)')
    const onResize = () => {
      if (mq.matches) setMenuOpen(false)
    }
    window.addEventListener('keydown', onKey)
    mq.addEventListener('change', onResize)
    return () => {
      window.removeEventListener('keydown', onKey)
      mq.removeEventListener('change', onResize)
    }
  }, [menuOpen])

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#contenido" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-surface focus:px-3 focus:py-2">
        Saltar al contenido
      </a>
      <header className="relative z-40 bg-tinta text-white">
        <div className="relative z-20 mx-auto grid max-w-6xl grid-cols-[1fr_auto] items-center gap-x-6 px-5 py-3 md:grid-cols-[minmax(max-content,1fr)_auto_minmax(max-content,1fr)]">
          <Link to="/" className="flex items-center gap-2.5 justify-self-start" aria-label="Inicio">
            <img src="/favicon.svg" alt="" className="size-7" />
            <span className="font-wide text-[1.05rem] font-bold">
              datos<span className="text-celeste">.gob.ar</span>
              <span className="ml-2 font-normal text-white/60">explorador</span>
            </span>
          </Link>
          <nav className="hidden gap-1 md:col-start-2 md:flex" aria-label="Principal">
            {NAV.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                className={({ isActive }) =>
                  `whitespace-nowrap rounded-full px-3 py-1.5 text-sm ${isActive ? 'bg-white/15 text-white' : 'text-white/75 hover:text-white'}`
                }
              >
                {n.label}
              </NavLink>
            ))}
          </nav>
          <div className="flex items-center gap-1 justify-self-end md:col-start-3">
            <ThemeToggle />
            <button
              type="button"
              className="grid size-9 place-items-center rounded-full text-white/80 hover:bg-white/10 hover:text-white md:hidden"
              aria-expanded={menuOpen}
              aria-controls="menu-movil"
              aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
              onClick={() => setMenuOpen((o) => !o)}
            >
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                {menuOpen ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
              </svg>
            </button>
          </div>
        </div>

        {menuOpen && (
          <>
            <button type="button" className="absolute inset-x-0 top-full z-0 h-dvh cursor-default bg-black/40 md:hidden" aria-label="Cerrar menú" tabIndex={-1} onClick={() => setMenuOpen(false)} />
            <nav id="menu-movil" className="absolute inset-x-0 top-full z-10 border-t border-white/10 bg-tinta px-5 pb-4 pt-2 shadow-lg md:hidden" aria-label="Principal (móvil)">
              <ul className="flex flex-col">
                {NAV.map((n) => (
                  <li key={n.to}>
                    <NavLink
                      to={n.to}
                      className={({ isActive }) =>
                        `block rounded-lg px-3 py-3 text-base ${isActive ? 'bg-white/15 font-semibold text-white' : 'text-white/80 hover:bg-white/10 hover:text-white'}`
                      }
                    >
                      {n.label}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </nav>
          </>
        )}
      </header>

      <main id="contenido" className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-6 text-sm text-muted sm:flex-row sm:justify-between">
          <p>
            Datos del{' '}
            <a className="text-link underline" href={PORTAL} target="_blank" rel="noreferrer">
              Portal Nacional de Datos Abiertos
            </a>
            , consultados en vivo a través de su API pública (CKAN).
          </p>
          <p>
            Proyecto independiente, no oficial. Creado por{' '}
            <a className="font-semibold text-link underline-offset-2 hover:underline" href="https://carlos-spagnolo.vercel.app/" target="_blank" rel="noopener author">
              Carlos Spagnolo
            </a>
            .
          </p>
        </div>
      </footer>
    </div>
  )
}
