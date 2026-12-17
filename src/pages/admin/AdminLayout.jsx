import { useEffect, useRef } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'

const SECTIONS = [
  ['/admin/events', 'Мероприятия'],
  ['/admin/door', 'Вход по промокоду'],
  ['/admin/bookings', 'Бронирования'],
  ['/admin/wines', 'Вина'],
  ['/admin/plans', 'Тарифы'],
  ['/admin/payments', 'Платежи'],
]

export default function AdminLayout() {
  const { pathname } = useLocation()
  const nav = useRef(null)
  const section = SECTIONS.find(([to]) => pathname.startsWith(to))?.[0] ?? pathname

  // On phones the tabs scroll sideways: keep the current one in view.
  useEffect(() => {
    const active = nav.current?.querySelector('a.active')
    if (!active) return
    const box = nav.current
    const left = active.offsetLeft - (box.clientWidth - active.offsetWidth) / 2
    box.scrollTo({ left, behavior: 'smooth' })
  }, [section])

  return (
    <main className="page admin">
      <header className="admin__head">
        <p className="eyebrow">Панель управления</p>
        <h1 className="admin__title">
          Администрирование <em>WineGrade</em>
        </h1>
      </header>
      <div className="admin-nav-wrap">
        <nav ref={nav} className="admin-nav" aria-label="Разделы администрирования">
          {SECTIONS.map(([to, label]) => (
            <NavLink key={to} to={to}>
              {label}
            </NavLink>
          ))}
        </nav>
      </div>
      {/* Keyed by path so every section and form fades in on its own. */}
      <div className="admin__content" key={pathname}>
        <Outlet />
      </div>
    </main>
  )
}
