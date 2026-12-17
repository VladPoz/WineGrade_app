import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { wines as winesApi } from '../api'
import { AdminFab } from '../components/AdminFab'
import { WineCard } from '../components/WineCard'
import { Empty, ErrorState, Loader, PageHeader, Pagination } from '../components/ui'
import { plural } from '../lib/format'
import { typeKey, WINE_TYPES } from '../lib/theme'
import { useResource } from '../lib/useResource'

const PER_PAGE = 12

const SORTS = [
  ['name-asc', 'По названию, А → Я'],
  ['name-desc', 'По названию, Я → А'],
  ['rating-desc', 'Сначала высокий рейтинг'],
  ['rating-asc', 'Сначала низкий рейтинг'],
]

/**
 * The API filters by name and year and sorts on the server, but knows nothing about wine types.
 * Without a type the catalog pages on the server; with one, it loads every match and pages locally.
 */
async function loadCatalog({ search, year, sort, direction, type, page }) {
  const base = { search, year, sort, direction }
  if (!type) return winesApi.list({ ...base, page, per_page: PER_PAGE })

  const all = []
  for (let current = 1; ; current++) {
    const response = await winesApi.list({ ...base, page: current, per_page: 50 })
    all.push(...response.data)
    if (current >= response.last_page) break
  }
  const matching = all.filter((wine) => typeKey(wine.wine_type) === type)
  const last = Math.max(1, Math.ceil(matching.length / PER_PAGE))
  const currentPage = Math.min(Math.max(1, Number(page) || 1), last)
  return {
    data: matching.slice((currentPage - 1) * PER_PAGE, currentPage * PER_PAGE),
    current_page: currentPage,
    last_page: last,
    per_page: PER_PAGE,
    total: matching.length,
  }
}

function useDebounced(value, delay = 350) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])
  return debounced
}

export default function Catalog() {
  const [params, setParams] = useSearchParams()
  const [search, setSearch] = useState(params.get('search') ?? '')
  const [year, setYear] = useState(params.get('year') ?? '')
  const debounced = useDebounced(search.trim())

  const query = {
    search: params.get('search') || undefined,
    year: params.get('year') || undefined,
    sort: params.get('sort') || undefined,
    direction: params.get('direction') || undefined,
    type: params.get('type') || undefined,
    page: params.get('page') || undefined,
  }

  const update = (patch) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current)
        Object.entries(patch).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)))
        if (!('page' in patch)) next.delete('page')
        return next
      },
      { replace: !('page' in patch) },
    )

  useEffect(() => {
    if ((params.get('search') ?? '') === debounced) return
    update({ search: debounced })
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced])

  const { data, response, error, loading, reload } = useResource(
    () => loadCatalog(query),
    [query.search, query.year, query.sort, query.direction, query.type, query.page],
  )

  const sortValue = `${query.sort ?? 'name'}-${query.direction ?? (query.sort === 'rating' ? 'desc' : 'asc')}`
  const filtered = Boolean(query.search || query.year || query.type)
  const total = response?.total

  return (
    <main className="page catalog">
      <PageHeader
        eyebrow="Каталог"
        title={
          <>
            Вина, которые <em>стоит узнать</em>
          </>
        }
        lead="Красные и белые, тихие и игристые — с происхождением, сортом и рейтингом, который складывается из оценок участников дегустаций."
        aside={
          total != null && (
            <p className="page-header__stat">
              <span>{total}</span>
              {plural(total, 'вино', 'вина', 'вин')}
              {filtered ? ' найдено' : ' в каталоге'}
            </p>
          )
        }
      />

      <section className="filters" aria-label="Поиск и фильтры">
        <div className="filters__types" role="radiogroup" aria-label="Тип вина">
          <button type="button" role="radio" aria-checked={!query.type} className={`chip ${!query.type ? 'is-active' : ''}`} onClick={() => update({ type: null })}>
            Все
          </button>
          {WINE_TYPES.map((type) => (
            <button
              key={type.key}
              type="button"
              role="radio"
              aria-checked={query.type === type.key}
              className={`chip chip--${type.key} ${query.type === type.key ? 'is-active' : ''}`}
              onClick={() => update({ type: query.type === type.key ? null : type.key })}
            >
              <span className="chip__dot" aria-hidden />
              {type.label}
            </button>
          ))}
        </div>

        <div className="filters__controls">
          <label className="search-field">
            <svg viewBox="0 0 24 24" aria-hidden>
              <circle cx="10.5" cy="10.5" r="6.5" />
              <path d="M15.5 15.5 20 20" />
            </svg>
            <input type="search" placeholder="Название вина" value={search} onChange={(event) => setSearch(event.target.value)} aria-label="Поиск по названию" />
          </label>
          <label className="select-field">
            <span>Год</span>
            <input
              type="number"
              inputMode="numeric"
              placeholder="любой"
              min="1800"
              max="2100"
              value={year}
              onChange={(event) => {
                const value = event.target.value.slice(0, 4)
                setYear(value)
                if (value.length === 4 || !value) update({ year: value })
              }}
              aria-label="Год урожая"
            />
          </label>
          <label className="select-field select-field--sort">
            <span>Порядок</span>
            <select
              value={sortValue}
              onChange={(event) => {
                const [sort, direction] = event.target.value.split('-')
                update({ sort: sort === 'name' ? null : sort, direction: sort === 'name' && direction === 'asc' ? null : direction })
              }}
              aria-label="Сортировка"
            >
              {SORTS.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>

        {filtered && (
          <div className="filters__summary">
            <span className="muted">Фильтры:</span>
            {query.type && (
              <button type="button" className="pill" onClick={() => update({ type: null })}>
                {WINE_TYPES.find((type) => type.key === query.type)?.label} ×
              </button>
            )}
            {query.year && (
              <button
                type="button"
                className="pill"
                onClick={() => {
                  setYear('')
                  update({ year: null })
                }}
              >
                {query.year} год ×
              </button>
            )}
            {query.search && (
              <button
                type="button"
                className="pill"
                onClick={() => {
                  setSearch('')
                  update({ search: null })
                }}
              >
                «{query.search}» ×
              </button>
            )}
            <button
              type="button"
              className="text-link"
              onClick={() => {
                setSearch('')
                setYear('')
                setParams({}, { replace: true })
              }}
            >
              Сбросить всё
            </button>
          </div>
        )}
      </section>

      {loading && !data ? (
        <Loader />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : data.length === 0 ? (
        <Empty
          action={
            filtered && (
              <button
                type="button"
                className="btn btn--outline"
                onClick={() => {
                  setSearch('')
                  setYear('')
                  setParams({}, { replace: true })
                }}
              >
                Сбросить фильтры
              </button>
            )
          }
        >
          Под эти условия не подошло ни одно вино.
        </Empty>
      ) : (
        <div className={`wine-grid ${loading ? 'is-loading' : ''}`} key={`${query.type}-${query.page}-${query.sort}-${query.direction}`}>
          {data.map((wine, index) => (
            <WineCard key={wine.id} wine={wine} index={index} />
          ))}
        </div>
      )}

      <Pagination
        response={response}
        onPage={(page) => {
          update({ page: page > 1 ? String(page) : null })
          window.scrollTo({ top: 0, behavior: 'smooth' })
        }}
      />
      <AdminFab primary="wine" />
    </main>
  )
}
