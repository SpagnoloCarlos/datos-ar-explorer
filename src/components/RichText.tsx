import { Fragment } from 'react'

const URL_RE = /(https?:\/\/[^\s)<>"]+)/g
const MD_LINK = /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g

function linkify(text: string) {
  // Primero convierte enlaces Markdown, después URLs sueltas.
  const out: (string | { href: string; label: string })[] = []
  let last = 0
  for (const m of text.matchAll(MD_LINK)) {
    out.push(text.slice(last, m.index))
    out.push({ href: m[2], label: m[1] })
    last = m.index! + m[0].length
  }
  out.push(text.slice(last))
  return out.flatMap((part, i) =>
    typeof part === 'string'
      ? part.split(URL_RE).map((p, j) =>
          /^https?:\/\//.test(p) ? (
            <a key={`${i}-${j}`} href={p} target="_blank" rel="noreferrer" className="break-all">
              {p}
            </a>
          ) : (
            <Fragment key={`${i}-${j}`}>{p.replace(/[*_`#]+/g, '')}</Fragment>
          ),
        )
      : [
          <a key={i} href={part.href} target="_blank" rel="noreferrer">
            {part.label}
          </a>,
        ],
  )
}

/** Muestra descripciones de CKAN (Markdown simple) como párrafos con enlaces. */
export default function RichText({ text, className = '' }: { text?: string | null; className?: string }) {
  if (!text?.trim()) return null
  const paragraphs = text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
  return (
    <div className={`prose-ckan ${className}`}>
      {paragraphs.map((p, i) => (
        <p key={i}>{linkify(p.replace(/\n/g, ' '))}</p>
      ))}
    </div>
  )
}
