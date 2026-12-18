import type { ReactNode } from 'react'
import { monthNames, type Event } from '../data'
import { ArrowRight, X } from 'lucide-react'
import { Modal } from './Modal'

export function EventModal({ event, clock, onClose }: { event: Event; clock?: ReactNode; onClose: () => void }) {
  const titleId = `event-${event.id ?? event.title.toLowerCase().replace(/ /g, '-')}`
  // Events added this session have no photo, and nothing behind More Info or directions yet.
  const added = Boolean(event.id)

  return (
    <Modal className="event-modal" labelledBy={titleId} clock={clock} onClose={onClose}>
      <div className={`event-modal-media${event.image ? '' : ' is-plain'}`}>
        {event.image && <img src={event.image.src} alt={event.image.alt} />}
        <div className="event-modal-shade" />
        <span className="event-modal-date" aria-label={`${event.month} ${event.date}`}>
          <strong>{event.date}</strong>
          <span>{event.month}</span>
        </span>
        <button
          className="close-button event-modal-close"
          type="button"
          onClick={onClose}
          aria-label="Close event details"
          data-nav-default={added ? '' : undefined}
        >
          <X aria-hidden="true" size={26} />
        </button>
      </div>
      <div className="event-modal-content">
        <span className="event-label">{event.label}</span>
        <h2 id={titleId}>{event.title}</h2>
        {event.description && <p className="event-modal-description">{event.description}</p>}
        <dl className={`event-detail-grid${event.url ? ' has-link' : ''}`}>
          <div>
            <dt>Where</dt>
            <dd>{event.place}</dd>
          </div>
          <div>
            <dt>When</dt>
            <dd>{monthNames[event.month] ?? event.month} {event.date} · {event.time}</dd>
          </div>
          {event.url && (
            <div>
              <dt>Link</dt>
              <dd className="event-detail-link">{event.url}</dd>
            </div>
          )}
        </dl>
        {!added && (
          <div className="event-modal-actions">
            <button className="event-primary-action" type="button" data-nav-default="">More Info</button>
            <button className="event-secondary-action" type="button">
              Get directions <ArrowRight aria-hidden="true" size={19} />
            </button>
          </div>
        )}
      </div>
    </Modal>
  )
}
