import { useState } from 'react'

/** Logo del organismo; si no tiene o no carga, muestra un ícono genérico de institución. */
export default function OrgLogo({ src, className = 'size-12' }: { src?: string; className?: string }) {
  const [failed, setFailed] = useState(false)
  const showImage = Boolean(src) && !failed

  return (
    <span className={`grid shrink-0 place-items-center overflow-hidden rounded-lg ring-1 ring-line ${showImage ? 'bg-white p-1' : 'bg-accent-soft text-link'} ${className}`}>
      {showImage ? (
        <img src={src} alt="" loading="lazy" onError={() => setFailed(true)} className="max-h-full max-w-full object-contain" />
      ) : (
        <svg viewBox="0 0 24 24" className="size-1/2" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M3 9.5 12 4l9 5.5" />
          <path d="M4 10h16" />
          <path d="M6 10v7M10 10v7M14 10v7M18 10v7" />
          <path d="M3 20h18M4.5 17.5h15" />
        </svg>
      )}
    </span>
  )
}
