import { normalizeFormat } from '../lib/format.ts'

export default function FormatBadge({ format }: { format?: string | null }) {
  return (
    <span className="font-narrow inline-flex items-center rounded border border-line px-1.5 py-0.5 text-xs font-semibold text-muted">
      {normalizeFormat(format)}
    </span>
  )
}
