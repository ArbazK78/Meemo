import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'

interface Props {
  value: string | number
  type: 'text' | 'number' | 'select'
  placeholder?: string
  options?: string[]
  onChange: (value: string | number) => void
}

export function EditableCell({ value, type, placeholder, options, onChange }: Props) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(String(value))
  const inputRef = useRef<HTMLInputElement>(null)

  // Keep draft in sync when row data changes externally
  useEffect(() => {
    if (!editing) setDraft(String(value ?? ''))
  }, [value, editing])

  function startEdit() {
    setDraft(String(value ?? ''))
    setEditing(true)
  }

  function commit() {
    setEditing(false)
    const next = type === 'number' ? Number(draft) : draft
    if (next !== value) onChange(next)
  }

  function cancel() {
    setEditing(false)
    setDraft(String(value ?? ''))
  }

  // Auto-focus when editing starts
  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus()
      inputRef.current.select()
    }
  }, [editing])

  // ── Select type ─────────────────────────────────────────────
  if (type === 'select') {
    return (
      <select
        className="w-full h-full bg-transparent text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-ring rounded px-1 py-0.5 cursor-pointer border-0"
        value={String(value)}
        onChange={(e) => onChange(e.target.value)}
      >
        {options?.map((opt) => (
          <option key={opt} value={opt}>{opt}</option>
        ))}
      </select>
    )
  }

  // ── Text / Number — view mode ────────────────────────────────
  if (!editing) {
    return (
      <div
        onClick={startEdit}
        className={cn(
          'w-full h-full min-h-[28px] px-1.5 py-0.5 text-sm rounded cursor-text',
          'hover:bg-foreground/5 transition-colors',
          !value && value !== 0 ? 'text-muted-foreground' : 'text-foreground'
        )}
      >
        {value !== '' && value !== undefined && value !== null
          ? String(value)
          : <span className="text-muted-foreground/50">{placeholder}</span>}
      </div>
    )
  }

  // ── Text / Number — edit mode ────────────────────────────────
  return (
    <input
      ref={inputRef}
      type={type}
      value={draft}
      placeholder={placeholder}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') commit()
        if (e.key === 'Escape') cancel()
        if (e.key === 'Tab') commit()
      }}
      className={cn(
        'w-full h-full min-h-[28px] px-1.5 py-0.5 text-sm bg-background',
        'border border-ring rounded focus:outline-none',
        type === 'number' && 'text-right'
      )}
    />
  )
}
