import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { bookings, events, profile } from '../api'
import { CardForm } from '../components/CardForm'
import { priceLabel } from '../lib/events'
import { BackLink, DemoNotice, ErrorState, Loader } from '../components/ui'
import { LEGAL_AGE, confirmAdult, isAdultConfirmed } from '../lib/age'
import { formatDate, formatTime, formatWeekday, plural } from '../lib/format'
import { eventPhoto } from '../lib/media'
import { useResource } from '../lib/useResource'

function Step({ number, title, done, children, disabled }) {
  return (
    <section className={`checkout-step ${done ? 'is-done' : ''} ${disabled ? 'is-disabled' : ''}`}>
      <header className="checkout-step__head">
        <span className="checkout-step__num">{done ? '✓' : number}</span>
        <h2>{title}</h2>
      </header>
      <div className="checkout-step__body">{children}</div>
    </section>
  )
}

/** Booking checkout: confirm the age, pick a demo card for a paid tasting, send the request. */
export default function Booking() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data: event, error, loading, reload } = useResource(() => events.show(id), [id])
  const [adult, setAdult] = useState(() => isAdultConfirmed())
  const [cards, setCards] = useState(null)
  const [cardId, setCardId] = useState('')
  const [addingCard, setAddingCard] = useState(false)
  const [submitError, setSubmitError] = useState(null)
  const [declined, setDeclined] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    profile
      .cards()
      .then((response) => {
        setCards(response.data)
        if (response.data[0]) setCardId(String(response.data[0].id))
      })
      .catch(() => setCards([]))
  }, [])

  if (loading && !event) return <Loader />
  if (error) {
    return (
      <main className="page page--narrow">
        <BackLink to="/events">Все дегустации</BackLink>
        <ErrorState error={error} onRetry={reload} />
      </main>
    )
  }

  const free = Number(event.price) === 0
  const closed = event.status !== 'published' || event.available_places === 0
  const paymentReady = free || Boolean(cardId)
  const ready = adult && paymentReady && !closed

  const submit = async () => {
    setBusy(true)
    setSubmitError(null)
    setDeclined(false)
    try {
      const response = await bookings.create({ event_id: event.id, card_id: free ? null : Number(cardId) || null })
      navigate(`/bookings/${response.data.id}`, { state: { justBooked: true } })
    } catch (caught) {
      setDeclined(Boolean(caught.data?.payments))
      setSubmitError(caught)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="page checkout">
      <BackLink to={`/events/${event.id}`}>К мероприятию</BackLink>
      <h1 className="checkout__title">
        Бронирование <em>места</em>
      </h1>

      <div className="checkout__layout">
        <div className="checkout__steps">
          {closed && <p className="form-banner">Запись на это мероприятие закрыта.</p>}

          <Step number="1" title="Возраст" done={adult}>
            <label className="check">
              <input
                type="checkbox"
                checked={adult}
                onChange={(changeEvent) => {
                  if (changeEvent.target.checked) confirmAdult()
                  setAdult(changeEvent.target.checked)
                }}
              />
              <span>Подтверждаю, что мне исполнилось {LEGAL_AGE} лет. На входе могут попросить документ.</span>
            </label>
          </Step>

          <Step number="2" title="Оплата" done={adult && paymentReady && !addingCard} disabled={!adult}>
            {free ? (
              <p className="muted">Это бесплатная дегустация — карта не понадобится.</p>
            ) : cards === null ? (
              <Loader inline label="Загружаем ваши карты…" />
            ) : addingCard || cards.length === 0 ? (
              <CardForm
                onAdded={(card) => {
                  setCards((current) => [...current, card])
                  setCardId(String(card.id))
                  setAddingCard(false)
                }}
                onCancel={cards.length ? () => setAddingCard(false) : undefined}
              />
            ) : (
              <div className="card-choice" role="radiogroup" aria-label="Карта для оплаты">
                {cards.map((card) => (
                  <label key={card.id} className={`card-choice__item ${String(card.id) === cardId ? 'is-active' : ''}`}>
                    <input type="radio" name="card" value={card.id} checked={String(card.id) === cardId} onChange={() => setCardId(String(card.id))} disabled={!adult} />
                    <span className="card-choice__brand">{card.brand.toUpperCase()}</span>
                    <span className="card-choice__number">{card.masked_number}</span>
                    <span className="muted">{card.holder_name}</span>
                  </label>
                ))}
                <button type="button" className="text-link" onClick={() => setAddingCard(true)} disabled={!adult}>
                  + Добавить тестовую карту
                </button>
              </div>
            )}
            {!free && <DemoNotice />}
          </Step>

          <Step number="3" title="Подтверждение" disabled={!ready}>
            {submitError && (
              <p className="form-banner" role="alert">
                {submitError.message}
                {declined && ' Попробуйте другую карту.'}
              </p>
            )}
            <button type="button" onClick={submit} className={`btn btn--primary btn--large btn--wide ${busy ? 'is-busy' : ''}`} disabled={!ready || busy || addingCard}>
              {busy && <span className="spinner" aria-hidden />}
              {busy ? 'Отправляем…' : free ? 'Забронировать бесплатно' : `Оплатить ${priceLabel(event.price)}`}
            </button>
            <p className="muted small">
              После оплаты вы получите промокод для входа. Все бронирования — в <Link to="/profile">профиле</Link>.
            </p>
          </Step>
        </div>

        <aside className="checkout__summary">
          <img src={eventPhoto(event)} alt="" />
          <div className="checkout__summary-body">
            <p className="eyebrow">Тариф {event.plan.name}</p>
            <h2>{event.name}</h2>
            <dl>
              <div>
                <dt>Когда</dt>
                <dd>
                  {formatWeekday(event.event_date)}, {formatDate(event.event_date)}, {formatTime(event.start_time)}–{formatTime(event.end_time)}
                </dd>
              </div>
              <div>
                <dt>Где</dt>
                <dd>
                  {event.venue?.location ?? event.location}, {event.venue?.address ?? event.address}
                </dd>
              </div>
              <div>
                <dt>Программа</dt>
                <dd>
                  {event.wines.length} {plural(event.wines.length, 'вино', 'вина', 'вин')}
                </dd>
              </div>
              <div>
                <dt>Свободно</dt>
                <dd>
                  {event.available_places} из {event.capacity}
                </dd>
              </div>
            </dl>
            <p className="checkout__total">
              <span>Итого</span>
              <strong>{priceLabel(event.price)}</strong>
            </p>
          </div>
        </aside>
      </div>
    </main>
  )
}
