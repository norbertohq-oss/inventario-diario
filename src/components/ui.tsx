import type { ReactNode } from 'react'
import { clsx } from 'clsx'

export function Panel({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={clsx('rounded border border-[var(--brand-line)] bg-white p-4 shadow-sm shadow-[#007fa91a]', className)}>{children}</div>
}

export function SectionTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-4">
      <h2 className="text-2xl font-black text-[var(--brand-ink)]">{title}</h2>
      {subtitle && <p className="text-sm font-medium text-[var(--brand-muted)]">{subtitle}</p>}
    </div>
  )
}

export function NumberInput({ value, disabled = false, onChange }: { value: number; disabled?: boolean; onChange: (value: number) => void }) {
  return (
    <input
      type="number"
      inputMode="decimal"
      min="0"
      step="0.25"
      disabled={disabled}
      value={Number.isFinite(value) ? value : 0}
      onChange={(event) => onChange(Number(event.target.value))}
      className="brand-focus h-12 w-24 rounded border border-[var(--brand-line)] bg-[var(--brand-surface-soft)] px-3 text-center text-lg font-black disabled:bg-[#e5edf0]"
    />
  )
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <div className="rounded border border-dashed border-[var(--brand-line)] bg-[var(--brand-surface-soft)] p-6 text-center font-semibold text-[var(--brand-muted)]">{children}</div>
}
