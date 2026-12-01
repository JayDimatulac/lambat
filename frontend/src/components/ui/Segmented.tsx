import type { ReactNode } from 'react'

type Option<T extends string> = { value: T; label: ReactNode; aria?: string }

type Props<T extends string> = {
  value: T
  onChange: (v: T) => void
  options: Option<T>[]
  label: string
  className?: string
  tone?: 'teal' | 'coral'
  size?: 'md' | 'sm' // sm: a little smaller, so two toggles can sit in one row on a phone
}

// A pill-shaped toggle. One option is always selected.
export default function Segmented<T extends string>({ value, onChange, options, label, className = '', tone = 'teal', size = 'md' }: Props<T>) {
  const on = tone === 'coral' ? 'bg-coral text-deep shadow-raised' : 'bg-teal text-on-accent shadow-rest'
  return (
    <div role="radiogroup" aria-label={label} className={`inline-flex rounded-full border border-line bg-seafoam/50 ${size === 'sm' ? 'p-0.5' : 'p-1'} ${className}`}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          aria-label={o.aria}
          onClick={() => onChange(o.value)}
          className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full font-semibold transition ${size === 'sm' ? 'px-1.5 text-[0.8125rem] min-[360px]:px-2 sm:px-3 sm:text-sm' : 'px-3 text-sm'} ${
            o.value === value ? on : 'text-navy hover:bg-seafoam'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}