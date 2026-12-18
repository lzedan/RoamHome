import { formatTime } from './HomeSections'

/**
 * The time and date, kept in view over the pop-ups a guest may sit in for a while (search,
 * the agenda, an event), so "how long until this starts" never needs the modal closed.
 * It sits on the page margin in the bottom-right corner, clear of every modal's width.
 */
export function FloatingClock({ now, use24Hour }: { now: Date; use24Hour: boolean }) {
  return (
    <time className="floating-clock" dateTime={now.toISOString()}>
      <span className="sr-only">Current time: </span>
      <span className="floating-clock-time">{formatTime(now, use24Hour)}</span>
      <span className="floating-clock-date">
        {new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric' }).format(now)}
      </span>
    </time>
  )
}
