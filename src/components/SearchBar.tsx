import { useEffect, useState, type FormEvent } from 'react'

interface Props {
  initial?: string
  onSearch: (q: string) => void
  size?: 'lg' | 'md'
  placeholder?: string
}

export default function SearchBar({ initial = '', onSearch, size = 'md', placeholder = 'Buscar por tema, organismo o palabra clave' }: Props) {
  const [value, setValue] = useState(initial)
  useEffect(() => {
    setValue(initial)
  }, [initial])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    onSearch(value.trim())
  }

  const lg = size === 'lg'
  return (
    <form role="search" onSubmit={submit} className={`flex w-full items-center rounded-full bg-surface shadow-sm ring-1 ring-line focus-within:ring-2 focus-within:ring-link ${lg ? 'p-1.5' : 'p-1'}`}>
      <svg viewBox="0 0 24 24" className={`ml-3 shrink-0 text-muted ${lg ? 'size-5' : 'size-4'}`} fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
      <label className="sr-only" htmlFor={`busqueda-${size}`}>
        Buscar conjuntos de datos
      </label>
      <input
        id={`busqueda-${size}`}
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={placeholder}
        className={`min-w-0 flex-1 bg-transparent px-3 text-ink placeholder:text-muted focus:outline-none ${lg ? 'py-2.5 text-lg' : 'py-1.5'}`}
      />
      <button type="submit" className={`rounded-full bg-primary font-semibold text-on-primary hover:bg-primary-hover ${lg ? 'px-6 py-2.5' : 'px-4 py-1.5 text-sm'}`}>
        Buscar
      </button>
    </form>
  )
}
