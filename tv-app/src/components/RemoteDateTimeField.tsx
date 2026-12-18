import { ArrowLeftRight, ArrowUpDown } from 'lucide-react'
import { useState } from 'react'
import { getRemoteKey } from '../tv/keys'

type Part = 'month' | 'day' | 'year' | 'hour' | 'minute' | 'period'

// A remote has no number pad worth relying on, so minutes move in useful steps.
const minuteStep = 5

const daysIn = (year: number, monthIndex: number) => new Date(year, monthIndex + 1, 0).getDate()
const wrap = (value: number, size: number) => ((value % size) + size) % size

/**
 * A date and time the D-pad can set, in place of `datetime-local`, whose picker a remote
 * can't drive. Focus passes over it like a button; OK starts editing, Left/Right pick a
 * part, Up/Down change it, and OK or Back finishes. Each part wraps on its own (31 → 1
 * doesn't carry into the month), like a picker wheel.
 */
export function RemoteDateTimeField({
  id,
  label,
  value,
  use24Hour,
  minYear,
  maxYear,
  onChange,
}: {
  id: string
  /** Spoken with the value, since the visible label sits outside the button. */
  label: string
  value: Date
  use24Hour: boolean
  minYear: number
  maxYear: number
  onChange: (value: Date) => void
}) {
  const [editing, setEditing] = useState(false)
  const [partIndex, setPartIndex] = useState(0)
  const parts: Part[] = use24Hour
    ? ['month', 'day', 'year', 'hour', 'minute']
    : ['month', 'day', 'year', 'hour', 'minute', 'period']
  const activePart = editing ? parts[Math.min(partIndex, parts.length - 1)] : null

  const step = (part: Part, delta: number) => {
    const next = new Date(value.getTime())
    const year = next.getFullYear()
    const monthIndex = next.getMonth()
    const hours = next.getHours()

    if (part === 'month') {
      const month = wrap(monthIndex + delta, 12)
      next.setDate(Math.min(next.getDate(), daysIn(year, month)))
      next.setMonth(month)
    } else if (part === 'day') {
      next.setDate(wrap(next.getDate() - 1 + delta, daysIn(year, monthIndex)) + 1)
    } else if (part === 'year') {
      const target = Math.min(maxYear, Math.max(minYear, year + delta))
      next.setDate(Math.min(next.getDate(), daysIn(target, monthIndex)))
      next.setFullYear(target)
    } else if (part === 'hour') {
      next.setHours(use24Hour ? wrap(hours + delta, 24) : wrap(hours + delta, 12) + (hours >= 12 ? 12 : 0))
    } else if (part === 'minute') {
      const snapped = Math.floor(next.getMinutes() / minuteStep) * minuteStep
      const moved = snapped === next.getMinutes() || delta > 0 ? snapped + delta * minuteStep : snapped
      next.setMinutes(wrap(moved, 60))
    } else {
      next.setHours(wrap(hours + 12, 24))
    }

    onChange(next)
  }

  const hour = use24Hour ? String(value.getHours()).padStart(2, '0') : String(value.getHours() % 12 || 12)
  const segment = (part: Part, text: string) => (
    <span
      className="datetime-part"
      data-active={activePart === part || undefined}
      onClick={(event) => {
        // A pointer can pick the part directly; the button's click then starts editing.
        setPartIndex(parts.indexOf(part))
        if (editing) event.stopPropagation()
      }}
    >
      {text}
    </span>
  )

  const spoken = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: !use24Hour,
  }).format(value)

  return (
    <button
      id={id}
      className="datetime-field"
      type="button"
      data-editing={editing || undefined}
      aria-label={`${label}: ${spoken}. ${editing ? 'Left and right choose a part, up and down change it.' : 'Press OK to change.'}`}
      onClick={() => setEditing(true)}
      onBlur={() => setEditing(false)}
      onKeyDown={(event) => {
        if (!editing) return
        const key = getRemoteKey(event)
        if (!key) return
        event.preventDefault()
        event.stopPropagation()

        if (key === 'enter' || key === 'back') setEditing(false)
        else if (key === 'left') setPartIndex(Math.max(0, partIndex - 1))
        else if (key === 'right') setPartIndex(Math.min(parts.length - 1, partIndex + 1))
        else if (activePart) step(activePart, key === 'up' ? 1 : -1)
      }}
    >
      <span className="datetime-weekday">
        {new Intl.DateTimeFormat('en-US', { weekday: 'short' }).format(value)},
      </span>
      {segment('month', new Intl.DateTimeFormat('en-US', { month: 'short' }).format(value))}
      {segment('day', String(value.getDate()))}
      <span className="datetime-separator datetime-comma">,</span>
      {segment('year', String(value.getFullYear()))}
      <span className="datetime-separator">·</span>
      <span className="datetime-time">
        {segment('hour', hour)}
        <span>:</span>
        {segment('minute', String(value.getMinutes()).padStart(2, '0'))}
      </span>
      {!use24Hour && segment('period', value.getHours() >= 12 ? 'PM' : 'AM')}
      {editing && (
        <span className="datetime-hint" aria-hidden="true">
          <ArrowLeftRight aria-hidden="true" size={14} /> choose
          <ArrowUpDown aria-hidden="true" size={14} /> change
          <strong>OK</strong> done
        </span>
      )}
    </button>
  )
}
