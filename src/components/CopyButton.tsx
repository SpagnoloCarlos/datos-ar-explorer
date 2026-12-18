import { useState } from 'react'

export default function CopyButton({ text, label = 'Copiar', className = '' }: { text: string; label?: string; className?: string }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      /* el navegador bloqueó el portapapeles */
    }
  }
  return (
    <button type="button" onClick={copy} className={`rounded-full border border-line px-3 py-1 text-xs font-medium hover:bg-accent-soft ${className}`}>
      <span aria-live="polite">{copied ? 'Copiado' : label}</span>
    </button>
  )
}
