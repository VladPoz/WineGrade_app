import { Link } from 'react-router-dom'
import { events as eventsApi, plans as plansApi, wines as winesApi } from '../api'
import { Bottle } from '../components/Bottle'
import { EventCard } from '../components/EventCard'
import { priceLabel } from '../lib/events'
import { Loader, Reveal, Score } from '../components/ui'
import { countryName, formatDate, formatTime, plural } from '../lib/format'
import { PHOTOS, planPhoto } from '../lib/media'
import { themeFor, themeStyle, wineTypeLabel } from '../lib/theme'
import { useResource } from '../lib/useResource'

const today = () => new Date().toLocaleDateString('sv-SE')

const STEPS = [
  ['Изучайте', 'Каталог с происхождением, сортом, годом урожая и честным рейтингом участников.'],
  ['Бронируйте', 'Выберите вечер и тариф. Промокод для входа придёт сразу после оплаты.'],
  ['Пробуйте', 'Сомелье проведёт по программе: от первого бокала до последнего глотка.'],
  ['Оценивайте', 'QR-код на бутылке откроет форму: вкус, аромат и цвет — от одного до пяти.'],
]

function HeroSection({ nextEvent, total }) {
  return (
    <section className="home-hero">
      <div className="home-hero__media">
        <img src={PHOTOS.heroGlass} alt="Бокал красного вина и гроздь винограда" fetchPriority="high" />
      </div>
      <div className="home-hero__content">
        <p className="eyebrow eyebrow--light">Платформа винной культуры</p>
        <h1 className="home-hero__title">
          <span className="line">Вино —</span>
          <span className="line">
            это <em>история,</em>
          </span>
          <span className="line">рассказанная в бокале</span>
        </h1>
        <p className="home-hero__lead">
          Изучайте вина, приходите на дегустации и делитесь оценками. WineGrade собирает впечатления участников в
          рейтинг, которому можно доверять.
        </p>
        <div className="home-hero__actions">
          <Link to="/wines" className="btn btn--light">
            Открыть каталог
          </Link>
          <Link to="/events" className="btn btn--line-light">
            Дегустации
          </Link>
        </div>
        {total != null && (
          <p className="home-hero__count">
            <strong>{total}</strong> {plural(total, 'вино', 'вина', 'вин')} в каталоге
          </p>
        )}
      </div>

      {nextEvent && (
        <Link to={`/events/${nextEvent.id}`} className="home-hero__next">
          <span className="eyebrow">Ближайшая дегустация</span>
          <span className="home-hero__next-name">{nextEvent.name}</span>
          <span className="home-hero__next-meta">
            {formatDate(nextEvent.event_date)}, {formatTime(nextEvent.start_time)} · {priceLabel(nextEvent.price)}
          </span>
        </Link>
      )}
    </section>
  )
}

function GrapeRibbon({ wines }) {
  const grapes = [...new Set(wines.map((wine) => wine.grape_variety).filter(Boolean))]
  if (grapes.length < 3) return null
  const row = [...grapes, ...grapes]
  return (
    <div className="ribbon" aria-hidden>
      <div className="ribbon__track">
        {row.map((grape, index) => (
          <span key={`${grape}-${index}`}>
            {grape} <i>✦</i>
          </span>
        ))}
      </div>
    </div>
  )
}

function Popular({ wines }) {
  const [lead, ...rest] = wines
  if (!lead) return null
  const theme = themeFor(lead.wine_type)
  return (
    <section className="section popular">
      <Reveal className="section-head">
        <p className="eyebrow">Выбор участников</p>
        <h2 className="section-title">
          Популярные <em>вина</em>
        </h2>
        <Link to="/wines?sort=rating" className="text-link">
          Весь рейтинг →
        </Link>
      </Reveal>

      <div className="popular__grid">
        <Reveal as="article" className="popular__lead" style={themeStyle(theme)}>
          <Link to={`/wines/${lead.id}`} className="popular__lead-link">
            <span className="popular__rank">01</span>
            <div className="popular__lead-art">
              <Bottle wine={lead} theme={theme} />
            </div>
            <div className="popular__lead-text">
              <p className="eyebrow">
                {wineTypeLabel(lead.wine_type)} · {lead.production_year}
              </p>
              <h3>{lead.name}</h3>
              <p className="muted">
                {lead.producer}, {[lead.region, countryName(lead.country)].filter(Boolean).join(', ')}
              </p>
              <Score value={lead.rating.average} count={lead.rating.reviews_count} size="lg" />
            </div>
          </Link>
        </Reveal>

        <ol className="popular__list">
          {rest.map((wine, index) => (
            <Reveal as="li" key={wine.id} delay={index * 90}>
              <Link to={`/wines/${wine.id}`} className="popular__item" style={themeStyle(themeFor(wine.wine_type))}>
                <span className="popular__rank popular__rank--small">{String(index + 2).padStart(2, '0')}</span>
                <span className="popular__item-text">
                  <span className="popular__item-name">{wine.name}</span>
                  <span className="muted">
                    {wineTypeLabel(wine.wine_type)} · {wine.grape_variety} · {wine.production_year}
                  </span>
                </span>
                <Score value={wine.rating.average} size="sm" />
              </Link>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  )
}

function About({ totalWines, totalEvents }) {
  return (
    <section className="about">
      <div className="about__media">
        <img src={PHOTOS.vineyardSunset} alt="Ряды виноградника на закате" loading="lazy" />
      </div>
      <Reveal className="about__text">
        <p className="eyebrow">О платформе</p>
        <h2 className="section-title">
          Рейтинг, который <em>складывается</em> из впечатлений
        </h2>
        <p>
          В WineGrade нет оценок «от редакции». Каждая цифра в каталоге — среднее по отзывам гостей, которые попробовали вино
          на наших дегустациях и оценили его по трём критериям: вкусу, аромату и цвету.
        </p>
        <dl className="about__facts">
          <div>
            <dt>{totalWines ?? '—'}</dt>
            <dd>{plural(totalWines ?? 0, 'вино', 'вина', 'вин')} в каталоге</dd>
          </div>
          <div>
            <dt>{totalEvents ?? '—'}</dt>
            <dd>{plural(totalEvents ?? 0, 'дегустация', 'дегустации', 'дегустаций')} в афише</dd>
          </div>
          <div>
            <dt>3</dt>
            <dd>критерия оценки</dd>
          </div>
        </dl>
      </Reveal>
    </section>
  )
}

function Upcoming({ list }) {
  return (
    <section className="section upcoming">
      <Reveal className="section-head">
        <p className="eyebrow">Афиша</p>
        <h2 className="section-title">
          Ближайшие <em>дегустации</em>
        </h2>
        <Link to="/events" className="text-link">
          Все мероприятия →
        </Link>
      </Reveal>
      {list.length ? (
        <div className="event-rows">
          {list.map((event, index) => (
            <Reveal key={event.id} delay={index * 80}>
              <EventCard event={event} variant="row" index={index} />
            </Reveal>
          ))}
        </div>
      ) : (
        <p className="muted">Новые вечера появятся совсем скоро.</p>
      )}
    </section>
  )
}

function Steps() {
  return (
    <section className="steps">
      <Reveal className="steps__head">
        <p className="eyebrow eyebrow--light">Как это работает</p>
        <h2 className="section-title section-title--light">
          Четыре шага <em>от каталога до бокала</em>
        </h2>
      </Reveal>
      <ol className="steps__list">
        {STEPS.map(([title, text], index) => (
          <Reveal as="li" key={title} delay={index * 100}>
            <span className="steps__num">{String(index + 1).padStart(2, '0')}</span>
            <h3>{title}</h3>
            <p>{text}</p>
          </Reveal>
        ))}
      </ol>
    </section>
  )
}

function Plans({ plans }) {
  if (!plans?.length) return null
  return (
    <section className="section plans-teaser">
      <Reveal className="section-head">
        <p className="eyebrow">Форматы</p>
        <h2 className="section-title">
          Три тарифа — <em>три настроения</em>
        </h2>
      </Reveal>
      <div className="plans-teaser__grid">
        {plans.map((plan, index) => (
          <Reveal key={plan.id} delay={index * 90} className={`plan-tile plan-tile--${plan.name.toLowerCase()}`}>
            <img src={planPhoto(plan.name)} alt="" loading="lazy" />
            <div className="plan-tile__text">
              <p className="plan-tile__name">{plan.name}</p>
              <p className="plan-tile__meta">
                {plan.wine_count} {plural(plan.wine_count, 'вино', 'вина', 'вин')} · {plan.duration_minutes} мин
              </p>
              <p className="plan-tile__price">{priceLabel(plan.price)}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  )
}

function Closing() {
  return (
    <section className="closing">
      <img src={PHOTOS.toast} alt="" loading="lazy" />
      <Reveal className="closing__text">
        <h2>
          Лучшие вина <em>пробуют вместе</em>
        </h2>
        <Link to="/register" className="btn btn--light">
          Присоединиться
        </Link>
      </Reveal>
    </section>
  )
}

export default function Home() {
  const winesRes = useResource(() => winesApi.list({ sort: 'rating', per_page: 12 }), [])
  const eventsRes = useResource(() => eventsApi.list({ from: today(), per_page: 4 }), [])
  const plansRes = useResource(() => plansApi.list(), [])

  const wines = winesRes.data ?? []
  const upcoming = (eventsRes.data ?? []).filter((event) => event.status === 'published')
  const rated = wines.filter((wine) => wine.rating.average != null)
  const popular = (rated.length >= 4 ? rated : wines).slice(0, 4)

  return (
    <main className="home">
      <HeroSection nextEvent={upcoming[0]} total={winesRes.response?.total} />
      <GrapeRibbon wines={wines} />
      {winesRes.loading && !winesRes.data ? <Loader /> : <Popular wines={popular} />}
      <About totalWines={winesRes.response?.total} totalEvents={eventsRes.response?.total} />
      <Upcoming list={upcoming.slice(0, 3)} />
      <Steps />
      <Plans plans={plansRes.data} />
      <Closing />
    </main>
  )
}
