import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { admin, wines as winesApi } from '../../api'
import { Alert, ConfirmButton, DataTable, Empty, ErrorState, Loader, Pagination } from '../../components/ui'
import { formatDateTime, formatScore } from '../../lib/format'
import { themeFor, wineTypeLabel } from '../../lib/theme'
import { useResource } from '../../lib/useResource'

function Reviews({ wineId, onClose }) {
  const [page, setPage] = useState(1)
  const { data: wine } = useResource(() => winesApi.show(wineId), [wineId])
  const { data, response, error, loading } = useResource(() => admin.wineReviews(wineId, { page }), [wineId, page])

  return (
    <section className="admin-card">
      <div className="admin-toolbar">
        <h3>Отзывы{wine ? ` о «${wine.name}»` : ''}</h3>
        <button type="button" className="btn btn--ghost btn--small" onClick={onClose}>
          Закрыть
        </button>
      </div>
      {wine && (
        <p className="muted">
          Средняя {formatScore(wine.rating.average)} · вкус {formatScore(wine.rating.taste)} · аромат {formatScore(wine.rating.aroma)} · цвет{' '}
          {formatScore(wine.rating.color)}
        </p>
      )}
      {loading && !data ? (
        <Loader />
      ) : error ? (
        <ErrorState error={error} />
      ) : data.length === 0 ? (
        <p className="muted">Отзывов пока нет.</p>
      ) : (
        <ul className="review-list">
          {data.map((review) => (
            <li key={review.id}>
              <p>
                <strong>{formatScore(review.overall_score)}</strong> · вкус {review.taste}, аромат {review.aroma}, цвет {review.color}
                <span className="muted">
                  {' '}
                  — {review.reviewer ?? 'участник'}, {formatDateTime(review.created_at)},{' '}
                  <Link to={`/admin/events/${review.event_id}`}>мероприятие № {review.event_id}</Link>
                </span>
              </p>
              {review.comment && <p className="review-list__comment">«{review.comment}»</p>}
            </li>
          ))}
        </ul>
      )}
      <Pagination response={response} onPage={setPage} />
    </section>
  )
}

export default function AdminWines() {
  const [params, setParams] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()
  const [message, setMessage] = useState(() => location.state?.flash ?? null)
  const [actionError, setActionError] = useState(null)

  // Show the flash once: drop it from history so a reload doesn't repeat it.
  useEffect(() => {
    if (location.state?.flash) navigate(location.pathname + location.search, { replace: true, state: null })
  }, [location, navigate])

  const search = params.get('search') || undefined
  const page = params.get('page') || undefined
  const reviewsFor = params.get('reviews')
  const { data, response, error, loading, reload } = useResource(() => winesApi.list({ search, page, per_page: 20 }), [search, page])

  const setParam = (key, value) =>
    setParams((current) => {
      const next = new URLSearchParams(current)
      if (value) next.set(key, value)
      else next.delete(key)
      if (key === 'search') next.delete('page')
      return next
    })

  const remove = async (wine) => {
    setActionError(null)
    setMessage(null)
    try {
      await admin.deleteWine(wine.id)
      setMessage(`«${wine.name}» удалено.`)
      reload()
    } catch (caught) {
      setActionError(caught.status === 409 ? 'Вино входит в программу мероприятия, удалить его нельзя.' : caught.message)
    }
  }

  return (
    <>
      <div className="admin-toolbar">
        <h2>Вина</h2>
        <form
          onSubmit={(event) => {
            event.preventDefault()
            setParam('search', new FormData(event.currentTarget).get('search'))
          }}
        >
          <input name="search" type="search" defaultValue={search} placeholder="Поиск по названию" aria-label="Поиск" />
        </form>
        <Link to="/admin/wines/new" className="btn btn--primary">
          + Новое вино
        </Link>
      </div>

      {message && <Alert kind="success" onClose={() => setMessage(null)}>{message}</Alert>}
      {actionError && <Alert kind="error" onClose={() => setActionError(null)}>{actionError}</Alert>}

      {reviewsFor && <Reviews wineId={reviewsFor} onClose={() => setParam('reviews', null)} />}

      {loading && !data ? (
        <Loader />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : data.length === 0 ? (
        <Empty>Вин не найдено.</Empty>
      ) : (
        <DataTable>
          <thead>
            <tr>
              <th>Вино</th>
              <th>Тип</th>
              <th>Происхождение</th>
              <th>Рейтинг</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {data.map((wine) => (
              <tr key={wine.id}>
                <td>
                  <span className="type-dot" style={{ background: themeFor(wine.wine_type).accent }} />{' '}
                  <Link to={`/wines/${wine.id}`}>{wine.name}</Link>
                  <br />
                  <span className="muted">
                    {wine.producer}, {wine.production_year}
                  </span>
                </td>
                <td>
                  {wineTypeLabel(wine.wine_type)}
                  <br />
                  <span className="muted">{wine.grape_variety}</span>
                </td>
                <td>{[wine.region, wine.country].filter(Boolean).join(', ')}</td>
                <td>
                  <button type="button" className="link-button" onClick={() => setParam('reviews', wine.id)}>
                    {formatScore(wine.rating.average)} ({wine.rating.reviews_count})
                  </button>
                </td>
                <td className="table__actions">
                  <Link to={`/admin/wines/${wine.id}/edit`} className="btn btn--ghost btn--small">
                    Изменить
                  </Link>
                  <ConfirmButton className="btn btn--ghost btn--small" question="Удалить?" onConfirm={() => remove(wine)}>
                    Удалить
                  </ConfirmButton>
                </td>
              </tr>
            ))}
          </tbody>
        </DataTable>
      )}
      <Pagination response={response} onPage={(next) => setParam('page', next)} />
    </>
  )
}
