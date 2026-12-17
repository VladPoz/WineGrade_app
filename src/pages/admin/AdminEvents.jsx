import { Link, useSearchParams } from 'react-router-dom'
import { admin } from '../../api'
import { Badge, DataTable, Empty, ErrorState, Loader, Pagination } from '../../components/ui'
import { EVENT_STATUS, formatDate, formatMoney, formatTime, STATUS_TONE } from '../../lib/format'
import { useResource } from '../../lib/useResource'

export default function AdminEvents() {
  const [params, setParams] = useSearchParams()
  const status = params.get('status') || undefined
  const page = params.get('page') || undefined
  const { data, response, error, loading, reload } = useResource(() => admin.events({ status, page, per_page: 20 }), [status, page])

  return (
    <>
      <div className="admin-toolbar">
        <h2>Мероприятия</h2>
        <select value={status ?? ''} onChange={(event) => setParams(event.target.value ? { status: event.target.value } : {})} aria-label="Статус">
          <option value="">Все статусы</option>
          {Object.entries(EVENT_STATUS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <Link to="/admin/events/new" className="btn btn--primary">
          + Новое мероприятие
        </Link>
      </div>

      {loading && !data ? (
        <Loader />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : data.length === 0 ? (
        <Empty>Мероприятий нет.</Empty>
      ) : (
        <DataTable>
          <thead>
            <tr>
              <th>Дата</th>
              <th>Название</th>
              <th>Тариф</th>
              <th>Места</th>
              <th>Цена</th>
              <th>Статус</th>
            </tr>
          </thead>
          <tbody>
            {data.map((event) => (
              <tr key={event.id}>
                <td>
                  {formatDate(event.event_date)}
                  <br />
                  <span className="muted">
                    {formatTime(event.start_time)}–{formatTime(event.end_time)}
                  </span>
                </td>
                <td>
                  <Link to={`/admin/events/${event.id}`}>{event.name}</Link>
                  <br />
                  <span className="muted">{event.location}</span>
                </td>
                <td>{event.plan.name}</td>
                <td>
                  {event.capacity - event.available_places} / {event.capacity}
                </td>
                <td>{formatMoney(event.price)}</td>
                <td>
                  <Badge tone={STATUS_TONE[event.status]}>{EVENT_STATUS[event.status]}</Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </DataTable>
      )}
      <Pagination
        response={response}
        onPage={(next) =>
          setParams((current) => {
            const nextParams = new URLSearchParams(current)
            nextParams.set('page', next)
            return nextParams
          })
        }
      />
    </>
  )
}
