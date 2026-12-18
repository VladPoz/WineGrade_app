import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { events, profile } from '../api'
import { useAuth } from '../auth/AuthContext'
import { AdminEditLink } from '../components/AdminFab'
import { Bottle } from '../components/Bottle'
import { priceLabel } from '../lib/events'
import { Badge, BackLink, ErrorState, Loader, Reveal } from '../components/ui'
import { BOOKING_STATUS, EVENT_STATUS, formatDate, formatTime, formatWeekday, plural, STATUS_TONE } from '../lib/format'
import { eventPhoto } from '../lib/media'
import { themeFor, wineTypeLabel } from '../lib/theme'
import { useResource } from '../lib/useResource'

function useActiveBooking(eventId) {
  const { user } = useAuth()
  const [booking, setBooking] = useState(null)

  useEffect(() => {
    if (!user || !eventId) return
    let cancelled = false
    profile
      .bookings({ per_page: 50 })
      .then((response) => {
        if (cancelled) return
        const own = response.data.filter((item) => item.event?.id === eventId && item.status !== 'cancelled')
        setBooking(own[0] ?? null)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [user, eventId])

  return booking
}

function ShareQr({ eventId }) {
  const [qr, setQr] = useState(null)
  const [open, setOpen] = useState(false)
  const [error, setError] = useState(null)

  const show = async () => {
    setOpen((value) => !value)
    if (qr) return
    try {
      setQr((await events.qr(eventId)).data)
    } catch (caught) {
      setError(caught.message)
    }
  }

  return (
    <div className="qr-share">
      <button type="button" className="text-link" onClick={show} aria-expanded={open}>
        {open ? 'Скрыть QR-код' : 'QR-код мероприятия'}
      </button>
      {open && (
        <div className="qr-share__box">
          {error ? <p className="muted">{error}</p> : qr ? <div className="qr-share__image" dangerouslySetInnerHTML={{ __html: qr.svg }} /> : <Loader inline label="Готовим QR…" />}
          {qr && <p className="qr-share__hint">Наведите камеру, чтобы открыть страницу на телефоне.</p>}
        </div>
      )}
    </div>
  )
}

function BookingPanel({ event, booking }) {
  const taken = event.capacity - event.available_places
  const percent = event.capacity ? (taken / event.capacity) * 100 : 0
  const canBook = event.status === 'published' && event.available_places > 0 && !booking

  return (
    <aside className="booking-panel">
      <p className="booking-panel__price">{priceLabel(event.price)}</p>
      <p className="booking-panel__plan">
        Тариф <strong>{event.plan.name}</strong> · {event.plan.wine_count} {plural(event.plan.wine_count, 'вино', 'вина', 'вин')}
      </p>

      <dl className="booking-panel__facts">
        <div>
          <dt>Дата</dt>
          <dd>
            {formatDate(event.event_date)}
            <span>{formatWeekday(event.event_date)}</span>
          </dd>
        </div>
        <div>
          <dt>Время</dt>
          <dd>
            {formatTime(event.start_time)}–{formatTime(event.end_time)}
            <span>{event.duration} мин</span>
          </dd>
        </div>
        <div>
          <dt>Место</dt>
          <dd>
            {event.venue?.location ?? event.location}
            <span>{event.venue?.address ?? event.address}</span>
          </dd>
        </div>
      </dl>

      {event.status === 'published' && (
        <div className="booking-panel__places">
          <div className="booking-panel__places-row">
            <span>Свободно</span>
            <strong>
              {event.available_places} из {event.capacity}
            </strong>
          </div>
          <span className="places-meter places-meter--large" aria-hidden>
            <span style={{ width: `${percent}%` }} />
          </span>
        </div>
      )}

      {booking ? (
        <div className="booking-panel__booked">
          <Badge tone={STATUS_TONE[booking.status]}>{BOOKING_STATUS[booking.status]}</Badge>
          <p>У вас уже есть бронирование на этот вечер.</p>
          {booking.promo_code && <code className="promo-inline">{booking.promo_code}</code>}
          <Link to={`/bookings/${booking.id}`} className="btn btn--outline btn--wide">
            Открыть бронирование
          </Link>
        </div>
      ) : canBook ? (
        <Link to={`/events/${event.id}/book`} className="btn btn--primary btn--wide btn--large">
          Забронировать место
        </Link>
      ) : (
        <p className="booking-panel__closed">
          {event.status === 'published'
            ? 'Все места заняты.'
            : event.status === 'completed'
              ? 'Вечер завершён. Участники могут оценить вина по QR-кодам на бутылках.'
              : EVENT_STATUS[event.status]}
        </p>
      )}
      {event.status !== 'draft' && <ShareQr eventId={event.id} />}
    </aside>
  )
}

// Split off the first letter (plus any leading punctuation) so the drop cap is the same on every text.
const DROP_CAP = /^(\P{L}*\p{L})([\s\S]*)$/u

function dropCap(text) {
  const [rest] = text.match(DROP_CAP) ?? ['', '', text]
  return (
    <p className="drop-cap">
      {rest}
    </p>
  )
}

export function EventView({ event }) {
  const booking = useActiveBooking(event.id)

  return (
    <main className="event-page">
      <section className="event-hero">
        <img src={eventPhoto(event)} alt="" className="event-hero__image" />
        <div className="event-hero__content">
          <div className="back-row back-row--light">
            <BackLink to="/events">Все дегустации</BackLink>
            <AdminEditLink to={`/admin/events/${event.id}`}>Управлять</AdminEditLink>
          </div>
          <p className="eyebrow eyebrow--light">
            {formatWeekday(event.event_date)}, {formatDate(event.event_date)} · {formatTime(event.start_time)}
          </p>
          <h1 className="event-hero__title">{event.name}</h1>
          <div className="event-hero__tags">
            <span className={`plan-tag plan-tag--${event.plan.name.toLowerCase()}`}>{event.plan.name}</span>
            <Badge tone={STATUS_TONE[event.status]}>{EVENT_STATUS[event.status]}</Badge>
          </div>
        </div>
      </section>

      <div className="event-layout">
        <div className="event-layout__main">
          {event.description && (
            <Reveal as="section" className="event-intro">
              {dropCap(event.description)}
            </Reveal>
          )}

          <Reveal as="section" className="event-section">
            <div className="event-section__head">
              <p className="eyebrow">Программа</p>
              <h2 className="section-title section-title--sm">
                {event.wines.length} {plural(event.wines.length, 'вино', 'вина', 'вин')} в бокалах
              </h2>
            </div>
            {event.wines.length === 0 ? (
              <p className="muted">Программа скоро появится.</p>
            ) : (
              <ol className="program-list">
                {event.wines.map((wine, index) => {
                  const theme = themeFor(wine.wine_type)
                  return (
                    <li key={wine.wine_id} style={{ '--type-accent': theme.accent, '--type-tint': theme.tint }}>
                      <span className="program-list__num">{String(index + 1).padStart(2, '0')}</span>
                      <span className="program-list__bottle">
                        <Bottle wine={{ ...wine, grape_variety: wineTypeLabel(wine.wine_type) }} theme={theme} />
                      </span>
                      <div className="program-list__text">
                        <Link to={`/wines/${wine.wine_id}`} className="program-list__name">
                          {wine.name}
                        </Link>
                        <p className="muted">
                          {wineTypeLabel(wine.wine_type)} · {wine.producer} · {wine.production_year}
                        </p>
                        {wine.note && <p className="program-list__note">{wine.note}</p>}
                      </div>
                    </li>
                  )
                })}
              </ol>
            )}
          </Reveal>

          {event.schedule.length > 0 && (
            <Reveal as="section" className="event-section">
              <div className="event-section__head">
                <p className="eyebrow">Расписание</p>
                <h2 className="section-title section-title--sm">Как пройдёт вечер</h2>
              </div>
              <ol className="timeline">
                {event.schedule.map((item) => (
                  <li key={item.id}>
                    <time>{formatTime(item.starts_at)}</time>
                    <div>
                      <p className="timeline__title">{item.title}</p>
                      {item.description && <p className="muted">{item.description}</p>}
                    </div>
                  </li>
                ))}
              </ol>
            </Reveal>
          )}

          <Reveal as="section" className="event-section plan-note">
            <p className="eyebrow">О тарифе</p>
            <h2 className="section-title section-title--sm">
              {event.plan.name}: {event.plan.wine_count} {plural(event.plan.wine_count, 'вино', 'вина', 'вин')}, {event.plan.duration_minutes} минут
            </h2>
            <p>{event.plan.program}</p>
          </Reveal>
        </div>

        <BookingPanel event={event} booking={booking} />
      </div>
    </main>
  )
}

export function EventPage({ load, deps }) {
  const { data, error, loading, reload } = useResource(load, deps)
  if (loading && !data) return <Loader />
  if (error) {
    return (
      <main className="page page--narrow">
        <BackLink to="/events">Все дегустации</BackLink>
        <ErrorState error={error} onRetry={error.status === 404 ? undefined : reload} />
      </main>
    )
  }
  return <EventView event={data} />
}

export default function EventDetail() {
  const { id } = useParams()
  return <EventPage load={() => events.show(id)} deps={[id]} />
}

export function EventScan() {
  const { token } = useParams()
  return <EventPage load={() => events.scan(token)} deps={[token]} />
}
