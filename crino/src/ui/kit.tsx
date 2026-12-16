import { useEffect, useState, type ReactNode } from 'react'
import { initials, avatarHue, dayMonthLabel, todayKey } from '../api'
import { months, useI18n, useT, weekdaysShort } from '../i18n'
import { Icon } from './Icon'

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`card ${className}`}>{children}</section>
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="section-title">
      <h2>{children}</h2>
      {action}
    </div>
  )
}

export function Avatar({
  name,
  size = 40,
  ring = false,
}: {
  name: string
  size?: number
  ring?: boolean
}) {
  const hue = avatarHue(name)
  return (
    <span
      className={`avatar${ring ? ' avatar-ring' : ''}`}
      style={{
        width: size,
        height: size,
        fontSize: size * 0.36,
        background: `linear-gradient(150deg, hsl(${hue} 55% 34%), hsl(${(hue + 40) % 360} 60% 20%))`,
      }}
      title={name}
    >
      {initials(name)}
    </span>
  )
}

export function Button({
  children,
  onClick,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  type = 'button',
  full = false,
  icon,
}: {
  children: ReactNode
  onClick?: () => void
  variant?: 'primary' | 'ghost' | 'danger' | 'soft'
  size?: 'sm' | 'md' | 'lg'
  disabled?: boolean
  loading?: boolean
  type?: 'button' | 'submit'
  full?: boolean
  icon?: string
}) {
  return (
    <button
      type={type}
      className={`btn btn-${variant} btn-${size}${full ? ' btn-full' : ''}`}
      onClick={onClick}
      disabled={disabled || loading}
    >
      {icon ? <Icon name={icon} size={size === 'sm' ? 16 : 18} /> : null}
      <span>{children}</span>
      {loading ? <span className="spinner" /> : null}
    </button>
  )
}

export function Field({
  label,
  children,
  hint,
}: {
  label: string
  children: ReactNode
  hint?: string
}) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {hint ? <span className="field-hint">{hint}</span> : null}
    </label>
  )
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T
  options: { value: T; label: string }[]
  onChange: (value: T) => void
}) {
  return (
    <div className="segmented" role="tablist">
      {options.map((option) => (
        <button
          key={option.value}
          role="tab"
          aria-selected={value === option.value}
          className={value === option.value ? 'active' : ''}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

export function Sheet({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean
  title: string
  onClose: () => void
  children: ReactNode
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  const t = useT()

  if (!open) return null
  return (
    <div className="sheet-wrap" role="dialog" aria-modal="true" aria-label={title}>
      <div className="sheet-backdrop" onClick={onClose} />
      <div className="sheet">
        <div className="sheet-handle" />
        <header className="sheet-head">
          <h3>{title}</h3>
          <button className="icon-btn" onClick={onClose} aria-label={t('common.close')}>
            <Icon name="x" />
          </button>
        </header>
        <div className="sheet-body">{children}</div>
      </div>
    </div>
  )
}

// تقويم صغير لاختيار نهار الخلاص (1 حتى 28)
export function DayPicker({
  value,
  onChange,
  max = 28,
}: {
  value: number
  onChange: (day: number) => void
  max?: number
}) {
  const [year, month] = todayKey().split('-').map(Number)
  const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay()
  const total = new Date(Date.UTC(year, month, 0)).getUTCDate()
  const cells: number[] = [
    ...Array.from({ length: firstWeekday }, () => 0),
    ...Array.from({ length: total }, (_, index) => index + 1),
  ]
  const weekdays = weekdaysShort()

  return (
    <div className="day-picker">
      <div className="day-picker-head">
        <span>
          {months()[month - 1]} {year}
        </span>
        <small>{value ? dayMonthLabel(value, todayKey()) : ''}</small>
      </div>
      <div className="day-grid head">
        {weekdays.map((day, index) => (
          <span key={index}>{day}</span>
        ))}
      </div>
      <div className="day-grid">
        {cells.map((day, index) =>
          day === 0 ? (
            <span key={`empty-${index}`} />
          ) : (
            <button
              key={day}
              type="button"
              className={`day-cell${day === value ? ' active' : ''}`}
              disabled={day > max}
              onClick={() => onChange(day)}
            >
              {day}
            </button>
          )
        )}
      </div>
    </div>
  )
}

export function Empty({ icon = 'ball', title, body }: { icon?: string; title: string; body?: string }) {
  return (
    <div className="empty">
      <span className="empty-icon">
        <Icon name={icon} size={26} />
      </span>
      <strong>{title}</strong>
      {body ? <p>{body}</p> : null}
    </div>
  )
}

export function useCountdown(iso: string | null | undefined) {
  const t = useT()
  const { locale } = useI18n()
  const [label, setLabel] = useState('')
  const [soon, setSoon] = useState(false)

  useEffect(() => {
    if (!iso) return
    const tick = () => {
      const diff = new Date(iso).getTime() - Date.now()
      if (diff <= 0) {
        setLabel(t('common.timeUp'))
        setSoon(false)
        return
      }
      const days = Math.floor(diff / 86400000)
      const hours = Math.floor((diff % 86400000) / 3600000)
      const minutes = Math.floor((diff % 3600000) / 60000)
      setSoon(diff < 3 * 3600000)
      if (days > 0) setLabel(t('common.daysHours', { d: days, h: hours }))
      else if (hours > 0) setLabel(t('common.hoursMinutes', { h: hours, m: minutes }))
      else setLabel(t('common.minutes', { m: minutes }))
    }
    tick()
    const timer = window.setInterval(tick, 30000)
    return () => window.clearInterval(timer)
  }, [iso, locale, t])

  return { label, soon }
}

export function CopyChip({ value, label }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      className="copy-chip"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value)
          setCopied(true)
          window.setTimeout(() => setCopied(false), 1400)
        } catch {
          setCopied(false)
        }
      }}
      type="button"
    >
      <span className="copy-chip-label">{label || value}</span>
      <Icon name={copied ? 'check' : 'copy'} size={15} />
    </button>
  )
}
