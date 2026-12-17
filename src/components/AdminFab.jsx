import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'

const ACTIONS = {
  wine: { to: '/admin/wines/new', label: 'Добавить вино' },
  event: { to: '/admin/events/new', label: 'Добавить мероприятие' },
}

/**
 * Floating "+" for administrators on the public pages. `primary` is the action that fits the page;
 * the other one is offered in the small menu that unfolds above it. Renders nothing for everyone else.
 */
export function AdminFab({ primary = 'wine' }) {
  const { isAdmin } = useAuth()
  const location = useLocation()
  const [open, setOpen] = useState(false)
  const root = useRef(null)

  useEffect(() => {
    if (!open) return
    const onKey = (event) => event.key === 'Escape' && setOpen(false)
    const onClick = (event) => !root.current?.contains(event.target) && setOpen(false)
    window.addEventListener('keydown', onKey)
    window.addEventListener('pointerdown', onClick)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pointerdown', onClick)
    }
  }, [open])

  if (!isAdmin) return null

  const order = primary === 'event' ? ['event', 'wine'] : ['wine', 'event']
  const returnTo = location.pathname + location.search

  return (
    <div ref={root} className={`fab ${open ? 'is-open' : ''}`}>
      <ul className="fab__menu" id="admin-fab-menu" aria-hidden={!open}>
        {order.map((key, index) => (
          <li key={key} style={{ '--i': order.length - index }}>
            <Link
              to={ACTIONS[key].to}
              state={{ returnTo }}
              className="fab__action"
              tabIndex={open ? 0 : -1}
              onClick={() => setOpen(false)}
            >
              {ACTIONS[key].label}
            </Link>
          </li>
        ))}
      </ul>
      <button
        type="button"
        className="fab__button"
        aria-label={open ? 'Закрыть меню добавления' : 'Добавить (администратор)'}
        aria-expanded={open}
        aria-controls="admin-fab-menu"
        onClick={() => setOpen((value) => !value)}
      >
        <svg viewBox="0 0 24 24" aria-hidden>
          <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      </button>
    </div>
  )
}

/** A small "edit in the admin panel" link next to the back link, for administrators only. */
export function AdminEditLink({ to, children = 'Изменить' }) {
  const { isAdmin } = useAuth()
  const location = useLocation()
  if (!isAdmin) return null
  return (
    <Link to={to} state={{ returnTo: location.pathname }} className="admin-edit-link">
      <svg viewBox="0 0 24 24" aria-hidden>
        <path d="M4 20h4L19 9l-4-4L4 16z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      </svg>
      {children}
    </Link>
  )
}
