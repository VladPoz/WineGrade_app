import { useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { bookings } from '../api'
import { Alert, Badge, BackLink, ConfirmButton, DemoNotice, ErrorState, Loader } from '../components/ui'
import { BOOKING_STATUS, PAYMENT_STATUS, formatDate, formatDateTime, formatMoney, formatTime, formatWeekday, STATUS_TONE } from '../lib/format'
import { eventPhoto } from '../lib/media'
import { useResource } from '../lib/useResource'

function PaymentList({ payments }) {
  if (!payments?.length) return null
  return (
    <ul className="payments">
      {payments.map((payment) => (
        <li key={payment.id}>
          <span>
            <strong>{formatMoney(payment.amount)}</strong>
            <span className="muted">
              {payment.card ? `${payment.card.brand.toUpperCase()} ${payment.card.masked_number}` : 'без карты'} · {formatDateTime(payment.created_at)}
            </span>
          </span>
          <Badge tone={STATUS_TONE[payment.status]}>{PAYMENT_STATUS[payment.status]}</Badge>
        </li>
      ))}
    </ul>
  )
}

export default function BookingReceipt() {
  const { id } = useParams()
  const location = useLocation()
  const { data: booking, error, loading, reload, setData } = useResource(() => bookings.show(id), [id])
  const [actionError, setActionError] = useState(null)
  const [cancelled, setCancelled] = useState(false)

  if (loading && !booking) return <Loader />

  if (error) {
    return (
      <main className="page page--narrow">
        <BackLink to="/profile">В профиль</BackLink>
        <ErrorState error={error} onRetry={reload} />
      </main>
    )
  }

  const { event } = booking
  const canCancel = ['pending', 'confirmed'].includes(booking.status) && event?.status !== 'completed'

  const cancel = async () => {
    setActionError(null)
    try {
      const response = await bookings.cancel(booking.id)
      setData(() => response.data)
      setCancelled(true)
    } catch (caught) {
      setActionError(caught.message)
    }
  }

  return (
    <main className="page page--narrow receipt">
      <BackLink to="/profile">Мои бронирования</BackLink>
      <p className="eyebrow">Бронирование № {booking.id}</p>
      <h1 className="receipt__title">
        {booking.status === 'confirmed' ? (
          <>
            До встречи <em>за бокалом</em>
          </>
        ) : (
          BOOKING_STATUS[booking.status]
        )}
      </h1>

      {location.state?.justBooked && booking.status === 'confirmed' && (
        <Alert kind="success">Готово! Место забронировано. Покажите промокод на входе.</Alert>
      )}
      {cancelled && <Alert kind="info">Бронирование отменено, место вернулось в продажу.</Alert>}
      {actionError && <Alert kind="error">{actionError}</Alert>}

      <article className={`ticket ticket--${booking.status}`}>
        {event && <img className="ticket__image" src={eventPhoto(event)} alt="" />}
        <div className="ticket__main">
          <Badge tone={STATUS_TONE[booking.status]}>{BOOKING_STATUS[booking.status]}</Badge>
          {event && (
            <>
              <h2>
                <Link to={`/events/${event.id}`}>{event.name}</Link>
              </h2>
              <dl className="ticket__facts">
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
                  </dd>
                </div>
                <div>
                  <dt>Место</dt>
                  <dd>
                    {event.location}
                    <span>{event.address}</span>
                  </dd>
                </div>
                <div>
                  <dt>Сумма</dt>
                  <dd>{Number(booking.amount) > 0 ? formatMoney(booking.amount) : 'Бесплатно'}</dd>
                </div>
              </dl>
            </>
          )}
        </div>
        <div className="ticket__stub">
          {booking.promo_code ? (
            <>
              <p className="ticket__stub-label">Промокод для входа</p>
              <p className={`promo ${booking.status === 'attended' ? 'promo--used' : ''}`}>{booking.promo_code}</p>
              {booking.status === 'attended' && <p className="muted small">Использован {formatDateTime(booking.attended_at)}</p>}
            </>
          ) : (
            <p className="muted">Промокода нет — бронирование не подтверждено.</p>
          )}
        </div>
      </article>

      {booking.status === 'attended' && event?.status === 'completed' && (
        <Alert kind="info">Спасибо, что были с нами! Отсканируйте QR-коды на бутылках, чтобы оценить вина.</Alert>
      )}

      {booking.payments?.length > 0 && (
        <section className="receipt__payments">
          <h2 className="section-title section-title--sm">Платежи</h2>
          <PaymentList payments={booking.payments} />
          <DemoNotice />
        </section>
      )}

      <div className="form-actions">
        {canCancel && (
          <ConfirmButton onConfirm={cancel} question="Отменить бронирование?">
            Отменить бронирование
          </ConfirmButton>
        )}
        <Link to="/events" className="btn btn--ghost">
          Другие дегустации
        </Link>
      </div>
    </main>
  )
}
