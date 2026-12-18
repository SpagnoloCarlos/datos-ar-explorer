/** Ícono de tema del portal, pintado con el color del texto (vía máscara CSS). */
export default function ThemeIcon({ src, className = 'size-4' }: { src?: string; className?: string }) {
  if (!src) return null
  return (
    <span
      aria-hidden
      className={`inline-block shrink-0 bg-current ${className}`}
      style={{ maskImage: `url("${src}")`, WebkitMaskImage: `url("${src}")`, maskSize: 'contain', maskRepeat: 'no-repeat', maskPosition: 'center' }}
    />
  )
}
