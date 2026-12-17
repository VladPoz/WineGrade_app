import { Link, useSearchParams } from 'react-router-dom'
import { admin } from '../../api'
import { Badge, DataTable, Empty, ErrorState, Loader, Pagination } from '../../components/ui'
import { BOOKING_STATUS, PAYMENT_STATUS, formatDate, formatDateTime, formatMoney, STATUS_TONE } from '../../lib/format'
import { useResource } from '../../lib/useResource'

export default function AdminBookings() {
  const [params, setParams] = useSearchParams()
  const query = {
    event_id: params.get('event_id') || undefined,
    status: params.get('status') || undefined,
    page: params.get('page') || undefined,
    per_page: 25,
  }
  const { data: eventList } = useResource(() => admin.events({ per_page: 100 }), [])
  const { data, response, error, loading, reload } = useResource(() => admin.bookings(query), [query.event_id, query.status, query.page])

  const setParam = (key, value) =>
    setParams((current) => {
      const next = new URLSearchParams(current)
      if (value) next.set(key, value)
      else next.delete(key)
      if (key !== 'page') next.delete('page')
      return next
    })

  return (
    <>
      <div className="admin-toolbar">
        <h2>Бронирования</h2>
        <select value={query.event_id ?? ''} onChange={(event) => setParam('event_id', event.target.value)} aria-label="Мероприятие">
          <option value="">Все мероприятия</option>
          {eventList?.map((event) => (
            <option key={event.id} value={event.id}>
              {formatDate(event.event_date)} — {event.name}
            </option>
          ))}
        </select>
        <select value={query.status ?? ''} onChange={(event) => setParam('status', event.target.value)} aria-label="Статус">
          <option value="">Все статусы</option>
          {Object.entries(BOOKING_STATUS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <Link to="/admin/door" className="btn btn--primary">
          Отметить вход
        </Link>
      </div>

      {loading && !data ? (
        <Loader />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : data.length === 0 ? (
        <Empty>Бронирований не найдено.</Empty>
      ) : (
        <DataTable>
          <thead>
            <tr>
              <th>№</th>
              <th>Участник</th>
              <th>Мероприятие</th>
              <th>Промокод</th>
              <th>Оплата</th>
              <th>Статус</th>
            </tr>
          </thead>
          <tbody>
            {data.map((booking) => {
              const payment = booking.payments?.at(-1)
              return (
                <tr key={booking.id}>
                  <td>
                    <Link to={`/bookings/${booking.id}`}>{booking.id}</Link>
                    <br />
                    <span className="muted">{formatDateTime(booking.created_at)}</span>
                  </td>
                  <td>
                    {booking.participant?.login ?? '—'}
                    <br />
                    <span className="muted">{booking.participant?.email}</span>
                  </td>
                  <td>
                    {booking.event ? (
                      <>
                        <Link to={`/admin/events/${booking.event.id}`}>{booking.event.name}</Link>
                        <br />
                        <span className="muted">{formatDate(booking.event.event_date)}</span>
                      </>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td>
                    {booking.promo_code ? (
                      booking.status === 'confirmed' ? (
                        <Link to={`/admin/door?code=${booking.promo_code}`}>
                          <code>{booking.promo_code}</code>
                        </Link>
                      ) : (
                        <code>{booking.promo_code}</code>
                      )
                    ) : (
                      '—'
                    )}
                  </td>
                  <td>
                    {formatMoney(booking.amount)}
                    {payment && (
                      <>
                        <br />
                        <span className="muted">{PAYMENT_STATUS[payment.status]}</span>
                      </>
                    )}
                  </td>
                  <td>
                    <Badge tone={STATUS_TONE[booking.status]}>{BOOKING_STATUS[booking.status]}</Badge>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </DataTable>
      )}
      <Pagination response={response} onPage={(page) => setParam('page', page)} />
    </>
  )
}
