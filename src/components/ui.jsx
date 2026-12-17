import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'

export function Loader({ label = 'Загрузка…', inline = false }) {
  return (
    <div className={`loader ${inline ? 'loader--inline' : ''}`} role="status">
      <span className="loader__glass" aria-hidden>
        <span />
      </span>
      <span>{label}</span>
    </div>
  )
}

export function ErrorState({ error, onRetry }) {
  if (!error) return null
  return (
    <div className="error-state" role="alert">
      <p>{error.message}</p>
      {onRetry && (
        <button type="button" className="btn btn--outline" onClick={onRetry}>
          Повторить
        </button>
      )}
    </div>
  )
}

export function Alert({ kind = 'info', children, onClose }) {
  if (!children) return null
  return (
    <div className={`alert alert--${kind}`} role={kind === 'error' ? 'alert' : 'status'}>
      <div>{children}</div>
      {onClose && (
        <button type="button" className="alert__close" onClick={onClose} aria-label="Закрыть">
          ×
        </button>
      )}
    </div>
  )
}

export function Field({ label, error, hint, children, className = '' }) {
  return (
    <label className={`field ${error ? 'field--invalid' : ''} ${className}`}>
      {label && <span className="field__label">{label}</span>}
      {children}
      {hint && !error && <span className="field__hint">{hint}</span>}
      {error && <span className="field__error">{error}</span>}
    </label>
  )
}

/** Numbered pages with gaps: 1 … 4 5 6 … 12. */
function pageItems(page, last) {
  const set = new Set([1, last, page - 1, page, page + 1].filter((n) => n >= 1 && n <= last))
  const sorted = [...set].sort((a, b) => a - b)
  const items = []
  sorted.forEach((n, index) => {
    if (index && n - sorted[index - 1] > 1) items.push(`gap-${n}`)
    items.push(n)
  })
  return items
}

export function Pagination({ response, onPage }) {
  if (!response || response.last_page <= 1) return null
  const { current_page: page, last_page: last } = response
  return (
    <nav className="pagination" aria-label="Страницы">
      <button type="button" className="pagination__step" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Предыдущая страница">
        ←
      </button>
      {pageItems(page, last).map((item) =>
        typeof item === 'number' ? (
          <button
            key={item}
            type="button"
            className={`pagination__page ${item === page ? 'is-current' : ''}`}
            aria-current={item === page ? 'page' : undefined}
            onClick={() => onPage(item)}
          >
            {item}
          </button>
        ) : (
          <span key={item} className="pagination__gap" aria-hidden>
            …
          </span>
        ),
      )}
      <button type="button" className="pagination__step" disabled={page >= last} onClick={() => onPage(page + 1)} aria-label="Следующая страница">
        →
      </button>
    </nav>
  )
}

export function Badge({ tone = 'neutral', children }) {
  return <span className={`badge badge--${tone}`}>{children}</span>
}

export function ScoreInput({ label, value, onChange, name }) {
  return (
    <fieldset className="score-input">
      <legend>{label}</legend>
      <div className="score-input__options">
        {[1, 2, 3, 4, 5].map((score) => (
          <label key={score} className={`score-input__drop ${value >= score ? 'is-active' : ''}`}>
            <input type="radio" name={name} value={score} checked={value === score} onChange={() => onChange(score)} />
            <span aria-hidden>●</span>
            <span className="visually-hidden">{score}</span>
          </label>
        ))}
        <span className="score-input__value">{value ? `${value} / 5` : '—'}</span>
      </div>
    </fieldset>
  )
}

export function RatingBar({ label, value }) {
  return (
    <div className="rating-bar">
      <span className="rating-bar__label">{label}</span>
      <span className="rating-bar__track">
        <span className="rating-bar__fill" style={{ width: `${((value ?? 0) / 5) * 100}%` }} />
      </span>
      <span className="rating-bar__value">{value == null ? '—' : value.toFixed(1)}</span>
    </div>
  )
}

export function DemoNotice({ children }) {
  return (
    <p className="demo-notice">
      <strong>Демо-оплата.</strong> {children ?? 'Деньги не списываются, принимаются только тестовые карты.'}
    </p>
  )
}

export function RequireAuth({ children, admin = false }) {
  const { user, ready, isAdmin } = useAuth()
  const location = useLocation()
  if (!ready) return <Loader />
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  if (admin && !isAdmin) return <Navigate to="/" replace />
  return children
}

export function Empty({ children, action }) {
  return (
    <div className="empty">
      <p>{children}</p>
      {action}
    </div>
  )
}

export function ConfirmButton({ onConfirm, children, question = 'Точно?', className = 'btn btn--outline', disabled }) {
  const [asking, setAsking] = useState(false)
  if (!asking) {
    return (
      <button type="button" className={className} onClick={() => setAsking(true)} disabled={disabled}>
        {children}
      </button>
    )
  }
  return (
    <span className="confirm">
      <span>{question}</span>
      <button
        type="button"
        className="btn btn--danger btn--small"
        onClick={() => {
          setAsking(false)
          onConfirm()
        }}
      >
        Да
      </button>
      <button type="button" className="btn btn--ghost btn--small" onClick={() => setAsking(false)}>
        Нет
      </button>
    </span>
  )
}

export function BackLink({ to, children = 'Назад' }) {
  return (
    <Link to={to} className="back-link">
      <span aria-hidden>←</span> {children}
    </Link>
  )
}

/** The editorial top of an inner page: a small eyebrow, a large serif title and a lead. */
export function PageHeader({ eyebrow, title, lead, aside, children, className = '' }) {
  return (
    <header className={`page-header ${className}`}>
      <div className="page-header__text">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1 className="page-header__title">{title}</h1>
        {lead && <p className="page-header__lead">{lead}</p>}
        {children}
      </div>
      {aside && <div className="page-header__aside">{aside}</div>}
    </header>
  )
}

/** Fades its children in once they scroll into view. */
export function Reveal({ as: Tag = 'div', className = '', delay = 0, style, children, ...rest }) {
  const ref = useRef(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const node = ref.current
    if (!node || typeof IntersectionObserver === 'undefined') {
      setVisible(true)
      return
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true)
          observer.disconnect()
        }
      },
      { rootMargin: '0px 0px -8% 0px' },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  return (
    <Tag ref={ref} className={`reveal ${visible ? 'is-visible' : ''} ${className}`} style={{ ...style, '--delay': `${delay}ms` }} {...rest}>
      {children}
    </Tag>
  )
}

/** A rating out of five drawn as five small drops, with the number beside it. */
export function Score({ value, count, size = 'md' }) {
  if (value == null) return <span className={`score score--${size} score--empty`}>Нет оценок</span>
  const percent = Math.max(0, Math.min(100, (Number(value) / 5) * 100))
  return (
    <span className={`score score--${size}`} title={`Средняя оценка ${Number(value).toFixed(2)} из 5`}>
      <span className="score__drops" aria-hidden style={{ '--fill': `${percent}%` }}>
        ●●●●●
      </span>
      <span className="score__value">{Number(value).toFixed(1)}</span>
      {count != null && <span className="score__count">({count})</span>}
    </span>
  )
}

/**
 * A table that turns into stacked cards on narrow screens: every cell gets its column title
 * as `data-label`, which the mobile styles print in front of the value.
 */
export function DataTable({ children, className = '' }) {
  const ref = useRef(null)
  useLayoutEffect(() => {
    const table = ref.current
    if (!table) return
    const titles = [...table.querySelectorAll('thead th')].map((th) => th.textContent.trim())
    table.querySelectorAll('tbody tr').forEach((row, rowIndex) => {
      row.style.setProperty('--i', Math.min(rowIndex, 12))
      ;[...row.children].forEach((cell, index) => {
        if (titles[index]) cell.dataset.label = titles[index]
        else delete cell.dataset.label
      })
    })
  })
  return (
    <div className="table-wrap">
      <table ref={ref} className={`table table--stack ${className}`}>
        {children}
      </table>
    </div>
  )
}
