import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { Field } from '../components/ui'
import { PHOTOS } from '../lib/media'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const LOGIN = /^[A-Za-z0-9_-]+$/

const RULES = {
  login: (value) =>
    !value.trim()
      ? 'Придумайте логин.'
      : value.length < 3
        ? 'Логин — не короче 3 символов.'
        : !LOGIN.test(value)
          ? 'Только латиница, цифры, «-» и «_».'
          : null,
  email: (value) => (!value.trim() ? 'Введите email.' : !EMAIL.test(value.trim()) ? 'Похоже, в адресе опечатка.' : null),
  password: (value) => (!value ? 'Введите пароль.' : null),
  newPassword: (value) => (!value ? 'Придумайте пароль.' : value.length < 8 ? 'Пароль — не короче 8 символов.' : null),
  confirmation: (value, form) => (!value ? 'Повторите пароль.' : value !== form.password ? 'Пароли не совпадают.' : null),
}

/**
 * Form state with validation that speaks up after a field is left or the form is sent,
 * and keeps the API's own field errors next to the fields they belong to.
 */
function useAuthForm(initial, rules, action) {
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState(initial)
  const [touched, setTouched] = useState({})
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  const problems = Object.fromEntries(Object.entries(rules).map(([key, rule]) => [key, rule(form[key], form)]))

  const bind = (key) => ({
    value: form[key],
    onChange: (event) => {
      setForm((current) => ({ ...current, [key]: event.target.value }))
      if (error?.errors?.[key]) setError(null)
    },
    onBlur: () => setTouched((current) => ({ ...current, [key]: true })),
    'aria-invalid': Boolean(touched[key] && problems[key]) || undefined,
  })

  const fieldError = (key, apiKey = key) => (touched[key] && problems[key]) || error?.field(apiKey)

  const submit = async (event) => {
    event.preventDefault()
    setTouched(Object.fromEntries(Object.keys(rules).map((key) => [key, true])))
    if (Object.values(problems).some(Boolean)) return
    setBusy(true)
    setError(null)
    try {
      await action({ ...form, email: form.email.trim() })
      navigate(location.state?.from ?? '/profile', { replace: true })
    } catch (caught) {
      setError(caught)
      setBusy(false)
    }
  }

  return { form, bind, fieldError, submit, error, busy }
}

function AuthLayout({ eyebrow, title, lead, photo, children }) {
  return (
    <main className="auth">
      <div className="auth__media">
        <img src={photo} alt="" />
        <blockquote className="auth__quote">
          «Вино — это поэзия, разлитая по бутылкам»
          <cite>Роберт Льюис Стивенсон</cite>
        </blockquote>
      </div>
      <div className="auth__panel">
        <div className="auth__inner">
          <p className="eyebrow">{eyebrow}</p>
          <h1 className="auth__title">{title}</h1>
          {lead && <p className="auth__lead">{lead}</p>}
          {children}
        </div>
      </div>
    </main>
  )
}

function Submit({ busy, children, busyLabel }) {
  return (
    <button type="submit" className={`btn btn--primary btn--wide btn--large ${busy ? 'is-busy' : ''}`} disabled={busy}>
      {busy && <span className="spinner" aria-hidden />}
      {busy ? busyLabel : children}
    </button>
  )
}

export function Login() {
  const { login, user } = useAuth()
  const location = useLocation()
  const { bind, fieldError, submit, error, busy } = useAuthForm({ email: '', password: '' }, { email: RULES.email, password: RULES.password }, login)

  if (user && !busy) return <Navigate to="/profile" replace />

  const general = error && !error.field('email') && !error.field('password') ? error.message : null

  return (
    <AuthLayout
      eyebrow="С возвращением"
      title={
        <>
          Вход в <em>WineGrade</em>
        </>
      }
      lead="Бронирования, избранные вина и ваши оценки ждут в профиле."
      photo={PHOTOS.grapesHands}
    >
      <form className="auth-form" onSubmit={submit} noValidate>
        {general && (
          <p className="form-banner" role="alert">
            {general}
          </p>
        )}
        <Field label="Email" error={fieldError('email')}>
          <input type="email" autoComplete="email" inputMode="email" {...bind('email')} />
        </Field>
        <Field label="Пароль" error={fieldError('password')}>
          <input type="password" autoComplete="current-password" {...bind('password')} />
        </Field>
        <Submit busy={busy} busyLabel="Входим…">
          Войти
        </Submit>
        <p className="auth-form__switch">
          Впервые здесь?{' '}
          <Link to="/register" state={location.state}>
            Создайте аккаунт
          </Link>
        </p>
      </form>
    </AuthLayout>
  )
}

export function Register() {
  const { register, user } = useAuth()
  const location = useLocation()
  const { form, bind, fieldError, submit, error, busy } = useAuthForm(
    { login: '', email: '', password: '', password_confirmation: '' },
    { login: RULES.login, email: RULES.email, password: RULES.newPassword, password_confirmation: RULES.confirmation },
    register,
  )

  if (user && !busy) return <Navigate to="/profile" replace />

  const general = error && !Object.keys(error.errors).length ? error.message : null
  const strength = Math.min(4, [/.{8,}/, /[A-ZА-Я]/, /\d/, /[^A-Za-zА-Яа-я0-9]/].filter((rule) => rule.test(form.password)).length)

  return (
    <AuthLayout
      eyebrow="Новый участник"
      title={
        <>
          Присоединяйтесь к <em>дегустациям</em>
        </>
      }
      lead="Аккаунт нужен, чтобы бронировать места, сохранять вина в избранное и оценивать их после вечера."
      photo={PHOTOS.vineyardLake}
    >
      <form className="auth-form" onSubmit={submit} noValidate>
        {general && (
          <p className="form-banner" role="alert">
            {general}
          </p>
        )}
        <Field label="Логин" hint="Латиница, цифры, «-» и «_», от 3 символов" error={fieldError('login')}>
          <input autoComplete="username" maxLength={50} {...bind('login')} />
        </Field>
        <Field label="Email" error={fieldError('email')}>
          <input type="email" autoComplete="email" inputMode="email" maxLength={255} {...bind('email')} />
        </Field>
        <div className="field-row">
          <Field label="Пароль" error={fieldError('password')}>
            <input type="password" autoComplete="new-password" {...bind('password')} />
          </Field>
          <Field label="Повторите пароль" error={fieldError('password_confirmation')}>
            <input type="password" autoComplete="new-password" {...bind('password_confirmation')} />
          </Field>
        </div>
        {form.password && (
          <div className={`strength strength--${strength}`} aria-live="polite">
            <span className="strength__bar">
              <span />
            </span>
            <span>{['Слишком простой', 'Слабый', 'Неплохой', 'Хороший', 'Надёжный'][strength]} пароль</span>
          </div>
        )}
        <Submit busy={busy} busyLabel="Создаём аккаунт…">
          Создать аккаунт
        </Submit>
        <p className="auth-form__switch">
          Уже с нами?{' '}
          <Link to="/login" state={location.state}>
            Войдите
          </Link>
        </p>
      </form>
    </AuthLayout>
  )
}
