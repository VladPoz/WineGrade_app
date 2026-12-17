import { Link, useSearchParams } from 'react-router-dom'
import { admin } from '../../api'
import { Badge, DataTable, DemoNotice, Empty, ErrorState, Loader, Pagination } from '../../components/ui'
import { PAYMENT_STATUS, formatDateTime, formatMoney, STATUS_TONE } from '../../lib/format'
import { useResource } from '../../lib/useResource'

export default function AdminPayments() {
  const [params, setParams] = useSearchParams()
  const status = params.get('status') || undefined
  const page = params.get('page') || undefined
  const { data, response, error, loading, reload } = useResource(() => admin.payments({ status, page, per_page: 25 }), [status, page])

  return (
    <>
      <div className="admin-toolbar">
        <h2>Платежи</h2>
        <select value={status ?? ''} onChange={(event) => setParams(event.target.value ? { status: event.target.value } : {})} aria-label="Статус">
          <option value="">Все</option>
          {Object.entries(PAYMENT_STATUS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>
      <DemoNotice>Все платежи симулированы: реальных списаний нет.</DemoNotice>

      {loading && !data ? (
        <Loader />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : data.length === 0 ? (
        <Empty>Платежей нет.</Empty>
      ) : (
        <DataTable>
          <thead>
            <tr>
              <th>№</th>
              <th>Дата</th>
              <th>Бронирование</th>
              <th>Карта</th>
              <th>Сумма</th>
              <th>Статус</th>
            </tr>
          </thead>
          <tbody>
            {data.map((payment) => (
              <tr key={payment.id}>
                <td>{payment.id}</td>
                <td>{formatDateTime(payment.created_at)}</td>
                <td>
                  <Link to={`/bookings/${payment.booking_id}`}>№ {payment.booking_id}</Link>
                </td>
                <td>{payment.card ? `${payment.card.brand.toUpperCase()} ${payment.card.masked_number}` : '—'}</td>
                <td>
                  {formatMoney(payment.amount)} <span className="muted">{payment.currency}</span>
                </td>
                <td>
                  <Badge tone={STATUS_TONE[payment.status]}>{PAYMENT_STATUS[payment.status]}</Badge>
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
