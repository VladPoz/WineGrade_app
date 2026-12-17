import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { profile } from '../api'
import { useAuth } from '../auth/AuthContext'
import { CardForm } from '../components/CardForm'
import { Alert, Badge, ConfirmButton, DemoNotice, Empty, ErrorState, Loader, Pagination } from '../components/ui'
import { BOOKING_STATUS, formatDate, formatMoney, formatScore, formatTime, plural, STATUS_TONE } from '../lib/format'
import { themeFor, wineTypeLabel } from '../lib/theme'
import { useResource } from '../lib/useResource'

const TABS = {
  bookings: 'Бронирования',
  favorites: 'Избранное',
  cards: 'Карты',
}

function Stats({ statistics }) {
  return (
    <div className="profile-stats">
      <div>
        <span className="profile-stats__value">{statistics.attended_events}</span>
        <span className="profile-stats__label">{plural(statistics.attended_events, 'дегустация', 'дегустации', 'дегустаций')}</span>
      </div>
      <div>
        <span className="profile-stats__value">{statistics.reviewed_wines}</span>
        <span className="profile-stats__label">{plural(statistics.reviewed_wines, 'оценённое вино', 'оценённых вина', 'оценённых вин')}</span>
      </div>
      <div>
        <span className="profile-stats__value">{formatScore(statistics.average_score)}</span>
        <span className="profile-stats__label">средняя оценка</span>
      </div>
    </div>
  )
}

function Bookings() {
  const [page, setPage] = useState(1)
  const { data, response, error, loading, reload } = useResource(() => profile.bookings({ page }), [page])

  if (loading && !data) return <Loader />
  if (error) return <ErrorState error={error} onRetry={reload} />
  if (!data.length) {
    return (
      <Empty action={<Link to="/events" className="btn btn--primary">Выбрать дегустацию</Link>}>
        Бронирований пока нет.
      </Empty>
    )
  }

  return (
    <>
      <ul className="booking-list">
        {data.map((booking) => (
          <li key={booking.id}>
            <Link to={`/bookings/${booking.id}`}>
              <div>
                <p className="booking-list__name">{booking.event?.name ?? `Бронирование № ${booking.id}`}</p>
                {booking.event && (
                  <p className="muted">
                    {formatDate(booking.event.event_date)}, {formatTime(booking.event.start_time)} ·{' '}
                    {Number(booking.amount) > 0 ? formatMoney(booking.amount) : 'бесплатно'}
                  </p>
                )}
                {booking.promo_code && booking.status === 'confirmed' && <code className="booking-list__code">{booking.promo_code}</code>}
              </div>
              <Badge tone={STATUS_TONE[booking.status]}>{BOOKING_STATUS[booking.status]}</Badge>
            </Link>
          </li>
        ))}
      </ul>
      <Pagination response={response} onPage={setPage} />
    </>
  )
}

function Favorites() {
  const { data, error, loading, reload, setData } = useResource(() => profile.favorites(), [])
  const [actionError, setActionError] = useState(null)

  if (loading && !data) return <Loader />
  if (error) return <ErrorState error={error} onRetry={reload} />
  if (!data.length) {
    return (
      <Empty action={<Link to="/wines" className="btn btn--primary">Открыть каталог</Link>}>
        В избранном пусто. Отмечайте понравившиеся вина сердечком.
      </Empty>
    )
  }

  const remove = async (id) => {
    setActionError(null)
    try {
      await profile.removeFavorite(id)
      setData((list) => list.filter((wine) => wine.id !== id))
    } catch (caught) {
      setActionError(caught.message)
    }
  }

  return (
    <>
      {actionError && <Alert kind="error">{actionError}</Alert>}
      <ul className="favorite-list">
        {data.map((wine) => (
          <li key={wine.id}>
            <span className="type-dot" style={{ background: themeFor(wine.wine_type).accent }} />
            <Link to={`/wines/${wine.id}`}>
              <strong>{wine.name}</strong>
              <span className="muted">
                {wineTypeLabel(wine.wine_type)} · {wine.producer} · {wine.production_year}
                {wine.rating.average != null && ` · ★ ${formatScore(wine.rating.average)}`}
              </span>
            </Link>
            <button type="button" className="unfav" onClick={() => remove(wine.id)} aria-label={`Убрать ${wine.name} из избранного`} title="Убрать из избранного">
              <svg viewBox="0 0 24 24" aria-hidden>
                <path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z" />
              </svg>
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}

function Cards() {
  const { data, error, loading, reload, setData } = useResource(() => profile.cards(), [])
  const [adding, setAdding] = useState(false)
  const [actionError, setActionError] = useState(null)

  if (loading && !data) return <Loader />
  if (error) return <ErrorState error={error} onRetry={reload} />

  const remove = async (id) => {
    setActionError(null)
    try {
      await profile.removeCard(id)
      setData((list) => list.filter((card) => card.id !== id))
    } catch (caught) {
      setActionError(caught.message)
    }
  }

  return (
    <>
      <DemoNotice>Храним только бренд и последние 4 цифры. CVV не запрашивается.</DemoNotice>
      {actionError && <Alert kind="error">{actionError}</Alert>}
      {data.length > 0 && (
        <ul className="card-list">
          {data.map((card) => (
            <li key={card.id} className={`bank-card bank-card--${card.brand.toLowerCase()}`}>
              <span className="bank-card__brand">{card.brand.toUpperCase()}</span>
              <span className="bank-card__number">{card.masked_number}</span>
              <span className="bank-card__meta">
                {card.holder_name} · {String(card.exp_month).padStart(2, '0')}/{String(card.exp_year).slice(-2)}
              </span>
              <ConfirmButton className="bank-card__remove" question="Удалить?" onConfirm={() => remove(card.id)}>
                Удалить
              </ConfirmButton>
            </li>
          ))}
        </ul>
      )}
      {adding ? (
        <CardForm
          onAdded={(card) => {
            setData((list) => [...list, card])
            setAdding(false)
          }}
          onCancel={() => setAdding(false)}
        />
      ) : (
        <button type="button" className="btn btn--outline" onClick={() => setAdding(true)}>
          + Добавить тестовую карту
        </button>
      )}
    </>
  )
}

export default function Profile() {
  const { user } = useAuth()
  const [params, setParams] = useSearchParams()
  const tab = TABS[params.get('tab')] ? params.get('tab') : 'bookings'
  const { data, error, reload } = useResource(() => profile.statistics(), [])

  return (
    <main className="page profile">
      <header className="profile__head">
        <span className="profile__avatar" aria-hidden>
          {user.login.slice(0, 1).toUpperCase()}
        </span>
        <div>
          <p className="eyebrow">{user.role === 'admin' ? 'Администратор' : 'Участник клуба'}</p>
          <h1 className="profile__name">{user.login}</h1>
          <p className="muted">
            {user.email}
            {user.role === 'admin' && (
              <>
                {' '}
                · <Link to="/admin">панель управления</Link>
              </>
            )}
          </p>
        </div>
        {error ? <ErrorState error={error} onRetry={reload} /> : data ? <Stats statistics={data} /> : null}
      </header>

      <div className="tabs" role="tablist" aria-label="Разделы профиля">
        {Object.entries(TABS).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            id={`tab-${key}`}
            aria-selected={tab === key}
            aria-controls="profile-panel"
            className={tab === key ? 'is-active' : ''}
            onClick={() => setParams({ tab: key }, { replace: true })}
          >
            {label}
          </button>
        ))}
      </div>

      <section className="tab-panel" role="tabpanel" id="profile-panel" aria-labelledby={`tab-${tab}`} key={tab}>
        {tab === 'bookings' && <Bookings />}
        {tab === 'favorites' && <Favorites />}
        {tab === 'cards' && <Cards />}
      </section>
    </main>
  )
}
