import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { admin, events } from '../../api'
import { Alert, BackLink, Badge, ConfirmButton, DataTable, ErrorState, Loader } from '../../components/ui'
import { EVENT_STATUS, formatDate, formatDateTime, formatMoney, formatScore, formatTime, STATUS_TONE } from '../../lib/format'
import { wineTypeLabel } from '../../lib/theme'
import { useResource } from '../../lib/useResource'

function Statistics({ eventId }) {
  const { data: stats, error, loading } = useResource(() => admin.eventStatistics(eventId), [eventId])
  if (loading && !stats) return <Loader />
  if (error) return <ErrorState error={error} />

  return (
    <section className="admin-card">
      <h3>Статистика</h3>
      <div className="stats stats--admin">
        <div>
          <span className="stats__value">
            {stats.booked_places}/{stats.capacity}
          </span>
          <span className="stats__label">мест занято</span>
        </div>
        <div>
          <span className="stats__value">{formatMoney(stats.simulated_revenue)}</span>
          <span className="stats__label">демо-выручка</span>
        </div>
        <div>
          <span className="stats__value">{stats.bookings.attended}</span>
          <span className="stats__label">пришли</span>
        </div>
        <div>
          <span className="stats__value">{formatScore(stats.average_score)}</span>
          <span className="stats__label">средняя оценка ({stats.reviews_count})</span>
        </div>
      </div>
      <p className="muted">
        Подтверждено {stats.bookings.confirmed}, ожидает {stats.bookings.pending}, отменено {stats.bookings.cancelled}, отклонённых платежей{' '}
        {stats.failed_payments}.
      </p>
      {stats.wines.length > 0 && (
        <DataTable className="table--compact">
          <thead>
            <tr>
              <th>Вино</th>
              <th>Отзывы</th>
              <th>Общая</th>
              <th>Вкус</th>
              <th>Аромат</th>
              <th>Цвет</th>
            </tr>
          </thead>
          <tbody>
            {stats.wines.map((wine) => (
              <tr key={wine.wine_id}>
                <td>{wine.name}</td>
                <td>{wine.reviews_count}</td>
                <td>{formatScore(wine.average_score)}</td>
                <td>{formatScore(wine.average_taste)}</td>
                <td>{formatScore(wine.average_aroma)}</td>
                <td>{formatScore(wine.average_color)}</td>
              </tr>
            ))}
          </tbody>
        </DataTable>
      )}
    </section>
  )
}

function QrCodes({ event }) {
  const load = () =>
    Promise.all([events.qr(event.id), ...event.wines.map((wine) => events.wineQr(event.id, wine.wine_id))]).then(([eventQr, ...wineQrs]) => ({
      data: { event: eventQr.data, wines: wineQrs.map((response, index) => ({ wine: event.wines[index], qr: response.data })) },
    }))
  const { data, error, loading } = useResource(load, [event.id])

  if (loading && !data) return <Loader label="Готовим QR-коды…" />
  if (error) return <ErrorState error={error} />

  return (
    <section className="admin-card qr-sheet">
      <div className="admin-toolbar">
        <h3>QR-коды</h3>
        <button type="button" className="btn btn--outline btn--small" onClick={() => window.print()}>
          Распечатать
        </button>
      </div>
      <div className="qr-grid">
        <figure>
          <div className="qr-box__image" dangerouslySetInnerHTML={{ __html: data.event.svg }} />
          <figcaption>
            <strong>{event.name}</strong>
            <span>Страница мероприятия</span>
          </figcaption>
        </figure>
        {data.wines.map(({ wine, qr }) => (
          <figure key={wine.wine_id}>
            <div className="qr-box__image" dangerouslySetInnerHTML={{ __html: qr.svg }} />
            <figcaption>
              <strong>{wine.name}</strong>
              <span>Оценка вина · {wine.producer}</span>
              <a href={qr.url} className="qr-box__link">
                {qr.url}
              </a>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  )
}

export default function AdminEventView() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data: event, error, loading, reload } = useResource(() => admin.event(id), [id])
  const [message, setMessage] = useState(null)
  const [actionError, setActionError] = useState(null)
  const [showQr, setShowQr] = useState(false)

  if (loading && !event) return <Loader />
  if (error) return <ErrorState error={error} onRetry={reload} />

  const act = async (action, success) => {
    setMessage(null)
    setActionError(null)
    try {
      await action(event.id)
      setMessage(success)
      reload()
    } catch (caught) {
      setActionError(caught.message)
    }
  }

  const remove = async () => {
    setActionError(null)
    try {
      await admin.deleteEvent(event.id)
      navigate('/admin/events')
    } catch (caught) {
      setActionError(caught.message)
    }
  }

  const { status } = event

  return (
    <>
      <BackLink to="/admin/events">Все мероприятия</BackLink>
      <div className="admin-toolbar">
        <h2>{event.name}</h2>
        <Badge tone={STATUS_TONE[status]}>{EVENT_STATUS[status]}</Badge>
      </div>

      {message && <Alert kind="success" onClose={() => setMessage(null)}>{message}</Alert>}
      {actionError && <Alert kind="error" onClose={() => setActionError(null)}>{actionError}</Alert>}

      <div className="admin-actions">
        {(status === 'draft' || status === 'published') && (
          <Link to={`/admin/events/${event.id}/edit`} className="btn btn--outline">
            Изменить
          </Link>
        )}
        {status === 'draft' && (
          <button type="button" className="btn btn--primary" onClick={() => act(admin.publishEvent, 'Мероприятие опубликовано, QR-коды созданы.')}>
            Опубликовать
          </button>
        )}
        {status === 'published' && (
          <ConfirmButton className="btn btn--primary" question="Завершить? Откроется окно оценки." onConfirm={() => act(admin.completeEvent, 'Мероприятие завершено. Участники могут оценивать вина.')}>
            Завершить
          </ConfirmButton>
        )}
        {(status === 'draft' || status === 'published') && (
          <ConfirmButton question="Отменить вместе с бронированиями?" onConfirm={() => act(admin.cancelEvent, 'Мероприятие и активные бронирования отменены.')}>
            Отменить
          </ConfirmButton>
        )}
        {status === 'draft' && (
          <ConfirmButton className="btn btn--danger" question="Удалить черновик?" onConfirm={remove}>
            Удалить
          </ConfirmButton>
        )}
        {status !== 'draft' && (
          <>
            <Link to={`/admin/bookings?event_id=${event.id}`} className="btn btn--ghost">
              Бронирования
            </Link>
            <Link to={`/events/${event.id}`} className="btn btn--ghost">
              Публичная страница
            </Link>
          </>
        )}
      </div>

      <div className="admin-columns">
        <section className="admin-card">
          <h3>Детали</h3>
          <dl className="spec-list spec-list--admin">
            <div>
              <dt>Дата</dt>
              <dd>
                {formatDate(event.event_date)}, {formatTime(event.start_time)}–{formatTime(event.end_time)} ({event.duration} мин)
              </dd>
            </div>
            <div>
              <dt>Площадка</dt>
              <dd>
                {event.location}, {event.address}
              </dd>
            </div>
            <div>
              <dt>Тариф</dt>
              <dd>
                {event.plan.name}, {formatMoney(event.price)}
              </dd>
            </div>
            <div>
              <dt>Места</dt>
              <dd>
                свободно {event.available_places} из {event.capacity}
              </dd>
            </div>
            {event.published_at && (
              <div>
                <dt>Опубликовано</dt>
                <dd>{formatDateTime(event.published_at)}</dd>
              </div>
            )}
            {event.completed_at && (
              <div>
                <dt>Завершено</dt>
                <dd>{formatDateTime(event.completed_at)}</dd>
              </div>
            )}
            {event.cancelled_at && (
              <div>
                <dt>Отменено</dt>
                <dd>{formatDateTime(event.cancelled_at)}</dd>
              </div>
            )}
          </dl>
          {event.description && <p>{event.description}</p>}
        </section>

        <section className="admin-card">
          <h3>
            Программа ({event.wines.length} из {event.plan.wine_count})
          </h3>
          {event.wines.length === 0 ? (
            <p className="muted">Вина ещё не выбраны.</p>
          ) : (
            <ol className="program program--compact">
              {event.wines.map((wine) => (
                <li key={wine.wine_id}>
                  <div>
                    <Link to={`/admin/wines?reviews=${wine.wine_id}`}>{wine.name}</Link>
                    <p className="muted">
                      {wineTypeLabel(wine.wine_type)} · {wine.producer} · {wine.production_year}
                    </p>
                    {wine.note && <p className="program__note">{wine.note}</p>}
                  </div>
                </li>
              ))}
            </ol>
          )}
          {event.schedule.length > 0 && (
            <>
              <h3>Расписание</h3>
              <ul className="timeline">
                {event.schedule.map((item) => (
                  <li key={item.id}>
                    <time>{formatTime(item.starts_at)}</time>
                    <div>
                      <p>{item.title}</p>
                      {item.description && <p className="muted">{item.description}</p>}
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>

      {status !== 'draft' && <Statistics eventId={event.id} key={`stats-${event.status}`} />}

      {status !== 'draft' && event.wines.length > 0 &&
        (showQr ? (
          <QrCodes event={event} />
        ) : (
          <button type="button" className="btn btn--outline" onClick={() => setShowQr(true)}>
            Показать QR-коды мероприятия и вин
          </button>
        ))}
    </>
  )
}
