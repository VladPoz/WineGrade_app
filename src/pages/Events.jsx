import { useEffect } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'
import { events, plans as plansApi } from '../api'
import { AdminFab } from '../components/AdminFab'
import { EventCard } from '../components/EventCard'
import { priceLabel } from '../lib/events'
import { Empty, ErrorState, Loader, PageHeader, Pagination, Reveal } from '../components/ui'
import { plural } from '../lib/format'
import { planPhoto } from '../lib/media'
import { useResource } from '../lib/useResource'

const PLAN_MOOD = {
  basic: 'Знакомство',
  standard: 'Погружение',
  premium: 'Коллекция',
}

function Plans() {
  const { hash } = useLocation()
  const { data } = useResource(() => plansApi.list(), [])

  useEffect(() => {
    if (data && hash === '#plans') document.getElementById('plans')?.scrollIntoView({ behavior: 'smooth' })
  }, [data, hash])

  if (!data?.length) return null
  return (
    <section className="plans" id="plans">
      <Reveal className="section-head">
        <p className="eyebrow">Тарифы</p>
        <h2 className="section-title">
          Выберите <em>глубину</em> погружения
        </h2>
      </Reveal>
      <div className="plans__grid">
        {data.map((plan, index) => (
          <Reveal as="article" key={plan.id} delay={index * 100} className={`plan plan--${plan.name.toLowerCase()}`}>
            <div className="plan__media">
              <img src={planPhoto(plan.name)} alt="" loading="lazy" />
            </div>
            <p className="plan__mood">{PLAN_MOOD[plan.name.toLowerCase()] ?? 'Дегустация'}</p>
            <h3 className="plan__name">{plan.name}</h3>
            <p className="plan__price">{priceLabel(plan.price)}</p>
            <ul className="plan__facts">
              <li>
                {plan.wine_count} {plural(plan.wine_count, 'вино', 'вина', 'вин')} в программе
              </li>
              <li>{plan.duration_minutes} минут</li>
            </ul>
            <p className="plan__program">{plan.program}</p>
          </Reveal>
        ))}
      </div>
    </section>
  )
}

export default function Events() {
  const [params, setParams] = useSearchParams()
  const query = {
    search: params.get('search') || undefined,
    from: params.get('from') || undefined,
    to: params.get('to') || undefined,
    page: params.get('page') || undefined,
    per_page: 7,
  }

  const { data, response, error, loading, reload } = useResource(() => events.list(query), [query.search, query.from, query.to, query.page])

  const update = (key, value) =>
    setParams((current) => {
      const next = new URLSearchParams(current)
      if (value) next.set(key, value)
      else next.delete(key)
      if (key !== 'page') next.delete('page')
      return next
    })

  const filtered = Boolean(query.search || query.from || query.to)
  const [feature, ...rest] = data ?? []
  const showFeature = feature && !query.page

  return (
    <main className="page events-page">
      <PageHeader
        eyebrow="Афиша"
        title={
          <>
            Дегустационные <em>вечера</em>
          </>
        }
        lead="Небольшие группы, продуманная программа и сомелье, который расскажет о каждом бокале. После вечера — оценка вин по QR-кодам."
        aside={
          response && (
            <p className="page-header__stat">
              <span>{response.total}</span>
              {plural(response.total, 'мероприятие', 'мероприятия', 'мероприятий')}
            </p>
          )
        }
      />

      <form
        className="filters filters--events"
        onSubmit={(event) => {
          event.preventDefault()
          update('search', new FormData(event.currentTarget).get('search').trim())
        }}
      >
        <label className="search-field">
          <svg viewBox="0 0 24 24" aria-hidden>
            <circle cx="10.5" cy="10.5" r="6.5" />
            <path d="M15.5 15.5 20 20" />
          </svg>
          <input name="search" type="search" placeholder="Название дегустации" defaultValue={query.search} key={query.search ?? ''} aria-label="Поиск" />
        </label>
        <label className="select-field">
          <span>С</span>
          <input type="date" value={query.from ?? ''} onChange={(event) => update('from', event.target.value)} aria-label="Дата с" />
        </label>
        <label className="select-field">
          <span>По</span>
          <input type="date" value={query.to ?? ''} onChange={(event) => update('to', event.target.value)} aria-label="Дата по" />
        </label>
        <button type="submit" className="btn btn--primary">
          Найти
        </button>
        {filtered && (
          <button type="button" className="text-link" onClick={() => setParams({})}>
            Сбросить
          </button>
        )}
      </form>

      {loading && !data ? (
        <Loader />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : data.length === 0 ? (
        <Empty>Подходящих дегустаций пока нет. Попробуйте другие даты.</Empty>
      ) : (
        <div className="event-grid" key={`${query.page}-${query.search}-${query.from}-${query.to}`}>
          {showFeature && <EventCard event={feature} variant="feature" />}
          {(showFeature ? rest : data).map((event, index) => (
            <EventCard key={event.id} event={event} index={index + 1} />
          ))}
        </div>
      )}

      <Pagination
        response={response}
        onPage={(page) => {
          update('page', page > 1 ? String(page) : null)
          window.scrollTo({ top: 0, behavior: 'smooth' })
        }}
      />

      <Plans />
      <AdminFab primary="event" />
    </main>
  )
}
