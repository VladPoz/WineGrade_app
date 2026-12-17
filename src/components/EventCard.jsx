import { Link } from 'react-router-dom'
import { placesLabel, priceLabel } from '../lib/events'
import { formatShortDate, formatTime, formatWeekday } from '../lib/format'
import { eventPhoto } from '../lib/media'

/**
 * A tasting. `variant="feature"` is the large first card of the events page,
 * `variant="row"` the compact line used on the landing page.
 */
export function EventCard({ event, variant = 'card', index = 0 }) {
  const [day, month] = formatShortDate(event.event_date).split(' ')
  const closed = event.status !== 'published' || event.available_places === 0
  const plan = String(event.plan?.name ?? '').toLowerCase()

  if (variant === 'row') {
    return (
      <Link to={`/events/${event.id}`} className="event-row" style={{ '--i': index }}>
        <span className="event-row__date">
          <span className="event-row__day">{day}</span>
          <span className="event-row__month">{month?.replace('.', '')}</span>
        </span>
        <span className="event-row__main">
          <span className="event-row__name">{event.name}</span>
          <span className="event-row__meta">
            {formatWeekday(event.event_date)}, {formatTime(event.start_time)} · {event.location}
          </span>
        </span>
        <span className={`plan-tag plan-tag--${plan}`}>{event.plan?.name}</span>
        <span className="event-row__price">{priceLabel(event.price)}</span>
        <span className="event-row__arrow" aria-hidden>
          →
        </span>
      </Link>
    )
  }

  return (
    <Link to={`/events/${event.id}`} className={`event-card event-card--${variant} ${closed ? 'is-closed' : ''}`} style={{ '--i': index }}>
      <div className="event-card__media">
        <img src={eventPhoto(event)} alt="" loading="lazy" />
        <span className="event-card__date">
          <span className="event-card__day">{day}</span>
          <span className="event-card__month">{month?.replace('.', '')}</span>
        </span>
        <span className={`plan-tag plan-tag--${plan} event-card__plan`}>{event.plan?.name}</span>
      </div>
      <div className="event-card__body">
        <p className="event-card__when">
          {formatWeekday(event.event_date)} · {formatTime(event.start_time)}–{formatTime(event.end_time)}
        </p>
        <h3 className="event-card__name">{event.name}</h3>
        {variant === 'feature' && event.description && <p className="event-card__text">{event.description}</p>}
        <p className="event-card__place">{event.location}</p>
        <div className="event-card__foot">
          <span className="event-card__price">{priceLabel(event.price)}</span>
          <span className={`event-card__places ${closed ? 'is-muted' : ''}`}>{placesLabel(event)}</span>
        </div>
        {event.status === 'published' && event.capacity > 0 && (
          <span className="places-meter" aria-hidden>
            <span style={{ width: `${((event.capacity - event.available_places) / event.capacity) * 100}%` }} />
          </span>
        )}
      </div>
    </Link>
  )
}
