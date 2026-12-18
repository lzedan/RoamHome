import { useEffect, useRef, useState, type ReactNode } from 'react'
import { eventMonths, monthKey, type Event, type EventMonth } from '../data'
import { pushBackHandler } from '../tv/backStack'
import { focusElement, getDefaultFocus } from '../tv/spatial'
import { ArrowLeft, ArrowRight, X } from 'lucide-react'
import { AddEventForm } from './AddEventForm'
import { Modal } from './Modal'

export function AllEventsModal({
  months,
  now,
  use24Hour,
  clock,
  onClose,
  onAddEvent,
  onSelectEvent,
}: {
  months: EventMonth[]
  now: Date
  use24Hour: boolean
  clock?: ReactNode
  onClose: () => void
  onAddEvent: (event: Event, month: EventMonth) => void
  onSelectEvent: (event: Event) => void
}) {
  const [selectedMonth, setSelectedMonth] = useState(() => monthKey(eventMonths[1]))
  const [isAdding, setIsAdding] = useState(false)
  const [notice, setNotice] = useState('')
  const surfaceRef = useRef<HTMLDivElement>(null)
  const previousMonthRef = useRef<HTMLButtonElement>(null)
  const nextMonthRef = useRef<HTMLButtonElement>(null)
  // Where focus goes once the agenda is back: the event just added, or the add button.
  const returnFocus = useRef<string | null>(null)
  const monthPosition = Math.max(0, months.findIndex((month) => monthKey(month) === selectedMonth))
  const month = months[monthPosition]
  const [featuredEvent, ...agendaEvents] = month.events
  const monthTitle = `${month.name} ${month.year}`
  const lastPosition = months.length - 1

  // While the form is open, Back returns to the agenda instead of closing the modal.
  useEffect(() => {
    if (!isAdding) return
    return pushBackHandler(() => {
      returnFocus.current = 'add-event-button'
      setIsAdding(false)
    })
  }, [isAdding])

  // Each view brings its own controls, so focus has to be placed again after a switch.
  useEffect(() => {
    const surface = surfaceRef.current?.closest<HTMLElement>('[data-nav-layer]')
    if (!surface) return
    const target = returnFocus.current ? document.getElementById(returnFocus.current) : null
    returnFocus.current = null
    const next = target ?? getDefaultFocus(surface)
    if (next) focusElement(next)
  }, [isAdding])

  const changeMonth = (delta: number) => {
    const position = Math.min(lastPosition, Math.max(0, monthPosition + delta))
    setSelectedMonth(monthKey(months[position]))
    setNotice('')

    // The button that was pressed is about to be disabled and would drop focus.
    if (position === 0 && nextMonthRef.current) focusElement(nextMonthRef.current)
    if (position === lastPosition && previousMonthRef.current) focusElement(previousMonthRef.current)
  }

  const formatAgendaDate = (event: Event) =>
    new Intl.DateTimeFormat('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    }).format(new Date(month.year, month.monthIndex, Number(event.date)))

  const eventCardId = (event: Event) => (event.id ? `agenda-${event.id}` : undefined)
  const openOnKey = (event: Event) => (keyboardEvent: React.KeyboardEvent) => {
    if (keyboardEvent.key === 'Enter' || keyboardEvent.key === ' ') {
      keyboardEvent.preventDefault()
      onSelectEvent(event)
    }
  }

  return (
    <Modal className="monthly-events-modal" labelledBy="monthly-events-title" clock={clock} onClose={onClose}>
      <div className="monthly-events-view" ref={surfaceRef}>
        {isAdding ? (
          <>
            <div className="monthly-events-header add-event-header">
              <button
                className="back-pill"
                type="button"
                aria-label="Back to all events"
                onClick={() => {
                  returnFocus.current = 'add-event-button'
                  setIsAdding(false)
                }}
              >
                <ArrowLeft aria-hidden="true" size={20} />
                Back
              </button>
              <h2 id="monthly-events-title">Add Event</h2>
            </div>
            <AddEventForm
              now={now}
              use24Hour={use24Hour}
              onSave={(event, targetMonth) => {
                onAddEvent(event, targetMonth)
                setSelectedMonth(monthKey(targetMonth))
                setNotice(`Added ${event.title}.`)
                returnFocus.current = eventCardId(event) ?? null
                setIsAdding(false)
              }}
            />
          </>
        ) : (
          <>
            <div className="monthly-events-header">
              <div>
                <span className="eyebrow">EVENTS NEAR YOU</span>
                <h2 id="monthly-events-title" aria-live="polite">{monthTitle}</h2>
              </div>
              <div className="month-controls" aria-label="Choose a month">
                <button
                  className="month-button previous-month"
                  type="button"
                  ref={previousMonthRef}
                  disabled={monthPosition === 0}
                  aria-label="Previous month"
                  onClick={() => changeMonth(-1)}
                >
                  <ArrowLeft aria-hidden="true" size={20} />
                </button>
                <button
                  className="month-button"
                  type="button"
                  ref={nextMonthRef}
                  disabled={monthPosition === lastPosition}
                  aria-label="Next month"
                  onClick={() => changeMonth(1)}
                >
                  <ArrowRight aria-hidden="true" size={20} />
                </button>
                <button className="close-button" type="button" onClick={onClose} aria-label="Close all events">
                  <X aria-hidden="true" size={26} />
                </button>
              </div>
            </div>

            <div className="monthly-events-body">
              {notice && <p className="agenda-notice" role="status">{notice}</p>}
              <p className="agenda-section-label">Up Next</p>
              <article
                className={`featured-month-event${featuredEvent.image ? '' : ' is-plain'}`}
                id={eventCardId(featuredEvent)}
                role="button"
                tabIndex={0}
                data-nav-default=""
                aria-label={`View details for ${featuredEvent.title}`}
                onClick={() => onSelectEvent(featuredEvent)}
                onKeyDown={openOnKey(featuredEvent)}
              >
                {featuredEvent.image && <img src={featuredEvent.image.src} alt={featuredEvent.image.alt} />}
                <div className="featured-month-shade" />
                <span className="featured-month-date">
                  <strong>{featuredEvent.date}</strong>
                  <span>{featuredEvent.month}</span>
                </span>
                <div className="featured-month-copy">
                  <span className="event-label">{featuredEvent.label}</span>
                  <h3>{featuredEvent.title}</h3>
                  <p>{featuredEvent.place} · {featuredEvent.time}</p>
                </div>
              </article>

              {agendaEvents.length > 0 && <p className="agenda-section-label later-events-label">Later This Month</p>}
              <div className="monthly-agenda">
                {agendaEvents.map((event) => (
                  <article
                    className={`agenda-event${event.image ? '' : ' is-plain'}`}
                    id={eventCardId(event)}
                    role="button"
                    tabIndex={0}
                    aria-label={`View details for ${event.title}`}
                    key={event.id ?? event.title}
                    onClick={() => onSelectEvent(event)}
                    onKeyDown={openOnKey(event)}
                  >
                    {event.image && <img src={event.image.src} alt="" />}
                    <div className="agenda-event-copy">
                      <time dateTime={`${month.year}-${String(month.monthIndex + 1).padStart(2, '0')}-${event.date}`}>
                        {formatAgendaDate(event)}
                      </time>
                      <span className="event-label">{event.label}</span>
                      <h3>{event.title}</h3>
                      <p>{event.place} · {event.time}</p>
                    </div>
                  </article>
                ))}
              </div>
              <button
                className="add-event-button"
                id="add-event-button"
                type="button"
                onClick={() => {
                  setNotice('')
                  setIsAdding(true)
                }}
              >
                + Add Event
              </button>
            </div>
          </>
        )}
      </div>
    </Modal>
  )
}
