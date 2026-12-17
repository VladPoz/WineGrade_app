import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { LEGAL_AGE, confirmAdult, isAdultConfirmed } from '../lib/age'

const YEAR = new Date().getFullYear()

const NAV = [
  ['/wines', 'Каталог'],
  ['/events', 'Дегустации'],
]

export function Logo({ light = false }) {
  return (
    <Link to="/" className={`logo ${light ? 'logo--light' : ''}`} aria-label="WineGrade — на главную">
      <span className="logo__mark" aria-hidden>
        <svg viewBox="0 0 24 32">
          <path d="M5 2h14c1.2 7 .6 12.5-4 14.3-.9.4-2 .6-2 .6V27h4.5v2.5h-11V27H11V16.9s-1.1-.2-2-.6C4.4 14.5 3.8 9 5 2z" />
        </svg>
      </span>
      <span className="logo__word">
        Wine<em>Grade</em>
      </span>
    </Link>
  )
}

function AccountLinks({ onNavigate }) {
  const { user, isAdmin, logout } = useAuth()
  const navigate = useNavigate()

  if (!user) {
    return (
      <>
        <NavLink to="/login" className="nav-link" onClick={onNavigate}>
          Войти
        </NavLink>
        <Link to="/register" className="btn btn--primary btn--small" onClick={onNavigate}>
          Регистрация
        </Link>
      </>
    )
  }

  return (
    <>
      {isAdmin && (
        <NavLink to="/admin" className="nav-link nav-link--admin" onClick={onNavigate}>
          Управление
        </NavLink>
      )}
      <NavLink to="/profile" className="account-chip" onClick={onNavigate} title="Мой профиль">
        <span className="account-chip__avatar" aria-hidden>
          {user.login.slice(0, 1).toUpperCase()}
        </span>
        <span className="account-chip__name">{user.login}</span>
      </NavLink>
      <button
        type="button"
        className="nav-link nav-link--button"
        onClick={async () => {
          onNavigate?.()
          await logout()
          navigate('/')
        }}
      >
        Выйти
      </button>
    </>
  )
}

function Header() {
  const { pathname } = useLocation()
  const [scrolled, setScrolled] = useState(false)
  const [menu, setMenu] = useState(false)
  // The landing page opens on a dark photograph: the header sits on it until the page scrolls.
  const overlay = pathname === '/' || /^\/events\/(\d+|scan\/[^/]+)$/.test(pathname)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    document.body.classList.toggle('no-scroll', menu)
    if (!menu) return
    const onKey = (event) => event.key === 'Escape' && setMenu(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menu])

  const close = () => setMenu(false)

  return (
    <header className={`site-header ${overlay && !scrolled && !menu ? 'site-header--overlay' : ''} ${scrolled ? 'is-scrolled' : ''}`}>
      <div className="site-header__inner">
        <Logo light={overlay && !scrolled && !menu} />
        <nav className="site-nav" aria-label="Основная навигация">
          {NAV.map(([to, label]) => (
            <NavLink key={to} to={to} className="nav-link">
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="site-header__account">
          <AccountLinks />
        </div>
        <button
          type="button"
          className={`burger ${menu ? 'is-open' : ''}`}
          onClick={() => setMenu((value) => !value)}
          aria-label={menu ? 'Закрыть меню' : 'Открыть меню'}
          aria-expanded={menu}
          aria-controls="mobile-menu"
        >
          <span />
          <span />
        </button>
      </div>

      <div id="mobile-menu" className={`mobile-menu ${menu ? 'is-open' : ''}`} aria-hidden={!menu} inert={!menu}>
        <nav className="mobile-menu__nav" aria-label="Меню">
          {[['/', 'Главная'], ...NAV].map(([to, label], index) => (
            <NavLink key={to} to={to} end={to === '/'} onClick={close} style={{ '--i': index }}>
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="mobile-menu__account">
          <AccountLinks onNavigate={close} />
        </div>
        <p className="mobile-menu__note">Дегустации, оценки и винная культура — в одном месте.</p>
      </div>
    </header>
  )
}

function Footer() {
  const { user } = useAuth()
  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <div className="site-footer__lead">
          <Logo light />
          <p className="site-footer__motto">
            Пробовать внимательно. <em>Оценивать честно.</em>
          </p>
        </div>
        <nav className="site-footer__cols" aria-label="Ссылки в подвале">
          <div>
            <p className="site-footer__title">Платформа</p>
            <Link to="/wines">Каталог вин</Link>
            <Link to="/events">Дегустации</Link>
            <Link to="/events#plans">Тарифы</Link>
          </div>
          <div>
            <p className="site-footer__title">Участникам</p>
            {user ? <Link to="/profile">Мой профиль</Link> : <Link to="/login">Вход</Link>}
            {user ? <Link to="/profile?tab=favorites">Избранное</Link> : <Link to="/register">Регистрация</Link>}
            <Link to="/profile?tab=bookings">Мои бронирования</Link>
          </div>
        </nav>
      </div>
      <div className="site-footer__legal">
        <p>© {YEAR} WineGrade · учебный проект</p>
        <p>Оплата демонстрационная — деньги не списываются. Чрезмерное употребление алкоголя вредит вашему здоровью. {LEGAL_AGE}+</p>
      </div>
    </footer>
  )
}

/** Asked once per browser: the platform is about alcohol. */
function AgeGate() {
  const [state, setState] = useState(() => (isAdultConfirmed() ? 'ok' : 'ask'))

  useEffect(() => {
    document.body.classList.toggle('no-scroll', state !== 'ok')
  }, [state])

  if (state === 'ok') return null

  return (
    <div className="age-gate" role="dialog" aria-modal="true" aria-labelledby="age-gate-title">
      <div className="age-gate__panel">
        <p className="eyebrow">WineGrade</p>
        {state === 'ask' ? (
          <>
            <h2 id="age-gate-title">
              Вам уже исполнилось <em>{LEGAL_AGE}</em>?
            </h2>
            <p className="age-gate__text">Платформа посвящена вину и дегустациям, поэтому открыта только совершеннолетним.</p>
            <div className="age-gate__actions">
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => {
                  confirmAdult()
                  setState('ok')
                }}
              >
                Да, мне {LEGAL_AGE}+
              </button>
              <button type="button" className="btn btn--ghost" onClick={() => setState('no')}>
                Нет
              </button>
            </div>
          </>
        ) : (
          <>
            <h2 id="age-gate-title">До встречи через несколько лет</h2>
            <p className="age-gate__text">Возвращайтесь, когда вам исполнится {LEGAL_AGE}. Мы сохраним для вас бокал.</p>
            <button type="button" className="btn btn--ghost" onClick={() => setState('ask')}>
              Я ошибся
            </button>
          </>
        )}
      </div>
    </div>
  )
}

export function Layout() {
  const { pathname, hash } = useLocation()

  useEffect(() => {
    if (hash) {
      document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' })
      return
    }
    window.scrollTo(0, 0)
  }, [pathname, hash])

  return (
    <div className="site">
      <a href="#main" className="skip-link">
        К содержанию
      </a>
      <Header />
      <div id="main" className="site__main">
        <Outlet />
      </div>
      <Footer />
      <AgeGate />
    </div>
  )
}
