import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { admin, profile, wines } from '../api'
import { useAuth } from '../auth/AuthContext'
import { AdminEditLink } from '../components/AdminFab'
import { Bottle } from '../components/Bottle'
import { WineCard } from '../components/WineCard'
import { Alert, BackLink, ErrorState, Loader, Pagination, RatingBar, Reveal, Score } from '../components/ui'
import { countryName, formatDateTime, formatScore, plural } from '../lib/format'
import { PHOTOS } from '../lib/media'
import { themeFor, themeStyle, wineTypeLabel } from '../lib/theme'
import { useResource } from '../lib/useResource'

function FavoriteButton({ wineId }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [favorite, setFavorite] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!user) return
    profile
      .favorites()
      .then((response) => setFavorite(response.data.some((wine) => wine.id === wineId)))
      .catch(() => setFavorite(false))
  }, [user, wineId])

  const toggle = async () => {
    if (!user) {
      navigate('/login', { state: { from: `/wines/${wineId}` } })
      return
    }
    setBusy(true)
    setError(null)
    try {
      if (favorite) await profile.removeFavorite(wineId)
      else await profile.addFavorite(wineId)
      setFavorite(!favorite)
    } catch (caught) {
      setError(caught.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <button type="button" className={`favorite ${favorite ? 'is-active' : ''}`} onClick={toggle} disabled={busy || (user && favorite === null)} aria-pressed={!!favorite}>
        <svg viewBox="0 0 24 24" aria-hidden>
          <path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z" />
        </svg>
        {favorite ? 'В избранном' : 'В избранное'}
      </button>
      {error && <Alert kind="error">{error}</Alert>}
    </>
  )
}

/** The API shares individual reviews with administrators only. */
function AdminReviews({ wineId }) {
  const [page, setPage] = useState(1)
  const { data, response, error, loading } = useResource(() => admin.wineReviews(wineId, { page, per_page: 5 }), [wineId, page])
  return (
    <Reveal as="section" className="wine-reviews">
      <div className="section-head section-head--small">
        <p className="eyebrow">Видно только администратору</p>
        <h2 className="section-title section-title--sm">Отзывы участников</h2>
      </div>
      {loading && !data ? (
        <Loader inline />
      ) : error ? (
        <ErrorState error={error} />
      ) : data.length === 0 ? (
        <p className="muted">Отзывов пока нет.</p>
      ) : (
        <ul className="quote-list">
          {data.map((review) => (
            <li key={review.id}>
              <p className="quote-list__score">{formatScore(review.overall_score)}</p>
              <div>
                {review.comment ? <blockquote>«{review.comment}»</blockquote> : <p className="muted">Без комментария</p>}
                <p className="quote-list__meta">
                  {review.reviewer ?? 'Участник'} · вкус {review.taste}, аромат {review.aroma}, цвет {review.color} · {formatDateTime(review.created_at)}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
      <Pagination response={response} onPage={setPage} />
    </Reveal>
  )
}

function MoreWines({ wine }) {
  const { data } = useResource(() => wines.list({ sort: 'rating', per_page: 8 }), [])
  const others = (data ?? []).filter((item) => item.id !== wine.id).slice(0, 4)
  if (!others.length) return null
  return (
    <section className="section more-wines">
      <Reveal className="section-head">
        <p className="eyebrow">Продолжить знакомство</p>
        <h2 className="section-title">
          Ещё <em>вина</em>
        </h2>
        <Link to="/wines" className="text-link">
          Весь каталог →
        </Link>
      </Reveal>
      <div className="wine-grid wine-grid--four">
        {others.map((item, index) => (
          <WineCard key={item.id} wine={item} index={index} />
        ))}
      </div>
    </section>
  )
}

export default function WineDetail() {
  const { id } = useParams()
  const { isAdmin } = useAuth()
  const { data: wine, error, loading, reload } = useResource(() => wines.show(id), [id])

  if (loading && !wine) return <Loader />

  if (error) {
    return (
      <main className="page page--narrow">
        <BackLink to="/wines">К каталогу</BackLink>
        <ErrorState error={error} onRetry={error.status === 404 ? undefined : reload} />
      </main>
    )
  }

  const theme = themeFor(wine.wine_type)
  const { rating } = wine
  const origin = [wine.region, countryName(wine.country)].filter(Boolean).join(', ')

  const specs = [
    ['Производитель', wine.producer],
    ['Страна', countryName(wine.country)],
    ['Регион', wine.region || '—'],
    ['Сорт винограда', wine.grape_variety],
    ['Тип', wineTypeLabel(wine.wine_type)],
    ['Год урожая', wine.production_year],
    ['Алкоголь', `${Number(wine.alcohol_percentage).toLocaleString('ru-RU')}%`],
  ]

  return (
    <main className="wine-page" style={themeStyle(theme)} key={wine.id}>
      <section className="wine-hero">
        <div className="wine-hero__stage">
          <span className="wine-hero__big-year" aria-hidden>
            {wine.production_year}
          </span>
          <Bottle wine={wine} theme={theme} className="wine-hero__bottle" />
        </div>

        <div className="wine-hero__text">
          <div className="back-row">
            <BackLink to="/wines">Каталог</BackLink>
            <AdminEditLink to={`/admin/wines/${wine.id}/edit`}>Изменить вино</AdminEditLink>
          </div>
          <p className="eyebrow eyebrow--type">
            {wineTypeLabel(wine.wine_type)} · {wine.grape_variety} · {wine.production_year}
          </p>
          <h1 className="wine-hero__title">{wine.name}</h1>
          <p className="wine-hero__origin">
            {wine.producer} — {origin}
          </p>
          <div className="wine-hero__rating">
            <Score value={rating.average} size="lg" />
            <span className="muted">
              {rating.reviews_count} {plural(rating.reviews_count, 'оценка', 'оценки', 'оценок')} участников
            </span>
          </div>
          <div className="wine-hero__actions">
            <FavoriteButton wineId={wine.id} />
            <Link to="/events" className="btn btn--outline">
              Попробовать на дегустации
            </Link>
          </div>
        </div>
      </section>

      <section className="wine-body">
        <Reveal className="wine-body__story">
          <p className="eyebrow">О вине</p>
          <p className="drop-cap">{wine.description || `${wine.name} — ${String(wineTypeLabel(wine.wine_type)).toLowerCase()} вино: ${origin}, урожай ${wine.production_year} года.`}</p>
        </Reveal>

        <Reveal as="dl" className="spec-table" delay={80}>
          {specs.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </Reveal>
      </section>

      <section className="wine-rating">
        <Reveal className="wine-rating__score">
          <p className="eyebrow">Рейтинг участников</p>
          {rating.reviews_count === 0 ? (
            <>
              <p className="wine-rating__big wine-rating__big--empty">—</p>
              <p className="muted">Это вино ещё не оценивали. Попробуйте его на дегустации и станьте первым.</p>
            </>
          ) : (
            <>
              <p className="wine-rating__big">
                {formatScore(rating.average)}
                <span>/ 5</span>
              </p>
              <p className="muted">
                Среднее по {rating.reviews_count} {plural(rating.reviews_count, 'оценке', 'оценкам', 'оценкам')} участников. Каждый оценивает вкус, аромат и цвет от одного до пяти.
              </p>
            </>
          )}
        </Reveal>
        <Reveal className="wine-rating__bars" delay={100}>
          <RatingBar label="Вкус" value={rating.taste} />
          <RatingBar label="Аромат" value={rating.aroma} />
          <RatingBar label="Цвет" value={rating.color} />
        </Reveal>
      </section>

      {isAdmin && <AdminReviews wineId={wine.id} />}

      <section className="band">
        <img src={PHOTOS.pourRed} alt="" loading="lazy" />
        <Reveal className="band__text">
          <p className="eyebrow eyebrow--light">Дегустации WineGrade</p>
          <h2>
            Оценка появляется <em>после бокала</em>
          </h2>
          <p>Посетите дегустацию, отсканируйте QR-код на бутылке и добавьте свой голос в рейтинг.</p>
          <Link to="/events" className="btn btn--light">
            Выбрать вечер
          </Link>
        </Reveal>
      </section>

      <MoreWines wine={wine} />
    </main>
  )
}
