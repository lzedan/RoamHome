import { ChevronsUpDown } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import type { Event, EventMonth } from '../data'
import { focusElement } from '../tv/spatial'
import { formatTime } from './HomeSections'
import { RemoteDateTimeField } from './RemoteDateTimeField'
import { RemoteTextField } from './RemoteTextField'

/**
 * The fields a calendar service would take (Google, Apple and Outlook all accept these),
 * so a later sync can map them across. For now an event lives only in this session.
 */
const calendars = ['Personal', 'Work', 'Family']
const hourMs = 60 * 60 * 1000
let addedCount = 0

/** The next half hour from now, a sensible default start. */
function nextHalfHour(now: Date) {
  const start = new Date(now.getTime())
  start.setSeconds(0, 0)
  start.setMinutes(start.getMinutes() < 30 ? 30 : 60)
  return start
}

function Field({
  htmlFor,
  label,
  required,
  className = '',
  children,
}: {
  htmlFor: string
  label: string
  required?: boolean
  className?: string
  children: ReactNode
}) {
  return (
    <div className={`form-field ${className}`}>
      <label htmlFor={htmlFor}>
        {label}
        {required && <span className="form-required" aria-hidden="true">*</span>}
      </label>
      {children}
    </div>
  )
}

export function AddEventForm({
  now,
  use24Hour,
  onSave,
}: {
  now: Date
  use24Hour: boolean
  onSave: (event: Event, month: EventMonth) => void
}) {
  const [title, setTitle] = useState('')
  const [start, setStart] = useState(() => nextHalfHour(now))
  const [end, setEnd] = useState(() => new Date(nextHalfHour(now).getTime() + hourMs))
  const [place, setPlace] = useState('')
  const [calendar, setCalendar] = useState(calendars[0])
  const [url, setUrl] = useState('')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState('')
  const thisYear = now.getFullYear()

  const reject = (fieldId: string, message: string) => {
    setError(message)
    const field = document.getElementById(fieldId)
    if (field) focusElement(field)
  }

  const submit = () => {
    const name = title.trim()
    const link = url.trim()
    if (!name) return reject('add-event-title', 'Enter an event name.')
    if (end.getTime() <= start.getTime()) return reject('add-event-end', 'End time must be after start time.')
    if (link && !/^https?:\/\//i.test(link)) return reject('add-event-url', 'Enter a URL starting with https:// or http://.')

    const monthName = new Intl.DateTimeFormat('en-US', { month: 'long' }).format(start)
    const endDay =
      end.toDateString() !== start.toDateString()
        ? `${new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(end)}, `
        : ''
    addedCount += 1

    onSave(
      {
        id: `added-${Date.now()}-${addedCount}`,
        title: name,
        date: String(start.getDate()).padStart(2, '0'),
        month: monthName.slice(0, 3).toUpperCase(),
        label: calendar.toUpperCase(),
        place: place.trim() || 'Location not set',
        time: `${formatTime(start, use24Hour)} – ${endDay}${formatTime(end, use24Hour)}`,
        description: notes.trim(),
        url: link || undefined,
      },
      { name: monthName, year: start.getFullYear(), monthIndex: start.getMonth(), events: [] },
    )
  }

  return (
    <form
      className="monthly-events-body add-event-form"
      noValidate
      onSubmit={(submission) => {
        submission.preventDefault()
        submit()
      }}
    >
      <div className="add-event-grid">
        <div className="add-event-column">
          <Field htmlFor="add-event-title" label="Name" required>
            <RemoteTextField
              id="add-event-title"
              value={title}
              maxLength={100}
              placeholder="Give your event a name"
              required
              navDefault
              onChange={(value) => {
                setTitle(value)
                setError('')
              }}
            />
          </Field>
          <Field htmlFor="add-event-start" label="Start time" required>
            <RemoteDateTimeField
              id="add-event-start"
              label="Start time"
              value={start}
              use24Hour={use24Hour}
              minYear={thisYear}
              maxYear={thisYear + 5}
              onChange={(next) => {
                // The end keeps the event's length as the start moves.
                setEnd(new Date(end.getTime() + next.getTime() - start.getTime()))
                setStart(next)
                setError('')
              }}
            />
          </Field>
          <Field htmlFor="add-event-end" label="End time">
            <RemoteDateTimeField
              id="add-event-end"
              label="End time"
              value={end}
              use24Hour={use24Hour}
              minYear={thisYear}
              maxYear={thisYear + 5}
              onChange={(next) => {
                setEnd(next)
                setError('')
              }}
            />
          </Field>
          <Field htmlFor="add-event-place" label="Location">
            <RemoteTextField id="add-event-place" value={place} maxLength={160} placeholder="Add a place" onChange={setPlace} />
          </Field>
        </div>
        <div className="add-event-column">
          <Field htmlFor="add-event-calendar" label="Calendar">
            <button
              id="add-event-calendar"
              className="calendar-field"
              type="button"
              aria-label={`Calendar: ${calendar}. Press OK to change.`}
              onClick={() => setCalendar(calendars[(calendars.indexOf(calendar) + 1) % calendars.length])}
            >
              <span>{calendar}</span>
              <ChevronsUpDown aria-hidden="true" size={18} />
            </button>
          </Field>
          <Field htmlFor="add-event-url" label="URL">
            <RemoteTextField
              id="add-event-url"
              value={url}
              maxLength={2048}
              placeholder="https://example.com"
              onChange={(value) => {
                setUrl(value)
                setError('')
              }}
            />
          </Field>
          <Field htmlFor="add-event-notes" label="Notes" className="form-field-notes">
            <RemoteTextField
              id="add-event-notes"
              value={notes}
              maxLength={2000}
              placeholder="Add any details"
              multiline
              onChange={setNotes}
            />
          </Field>
        </div>
      </div>
      <div className="add-event-footer">
        {error && <p className="form-error" role="alert">{error}</p>}
        <p className="form-note">Added events are kept for this session only.</p>
        <button className="event-primary-action" type="submit">Add Event</button>
      </div>
    </form>
  )
}
