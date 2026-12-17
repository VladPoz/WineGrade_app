import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { admin, fetchAllWines } from '../../api'
import { BackLink, ErrorState, Field, Loader } from '../../components/ui'
import { formatMoney, plural } from '../../lib/format'
import { wineTypeLabel } from '../../lib/theme'

const today = () => new Date().toLocaleDateString('sv-SE')

const emptyForm = {
  plan_id: '',
  name: '',
  description: '',
  location: 'WineGrade Loft',
  address: '',
  event_date: today(),
  start_time: '19:00',
  end_time: '20:00',
  capacity: 20,
  wines: [],
  schedule: [],
}

const fromEvent = (event) => ({
  plan_id: event.plan.id,
  name: event.name,
  description: event.description ?? '',
  location: event.location,
  address: event.address,
  event_date: event.event_date,
  start_time: event.start_time.slice(0, 5),
  end_time: event.end_time.slice(0, 5),
  capacity: event.capacity,
  wines: event.wines.map((wine) => ({ wine_id: wine.wine_id, note: wine.note ?? '' })),
  schedule: event.schedule.map((item) => ({
    starts_at: item.starts_at.slice(0, 5),
    title: item.title,
    description: item.description ?? '',
  })),
})

const addMinutes = (time, minutes) => {
  const [hours, mins] = time.split(':').map(Number)
  const total = (hours * 60 + mins + minutes) % (24 * 60)
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

export default function AdminEventForm() {
  const { id } = useParams()
  const editing = Boolean(id)
  const navigate = useNavigate()
  // Opened from the public events page with the admin "+" button.
  const returnTo = useLocation().state?.returnTo
  const [form, setForm] = useState(emptyForm)
  const [plans, setPlans] = useState(null)
  const [catalog, setCatalog] = useState(null)
  const [loadError, setLoadError] = useState(null)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const [pick, setPick] = useState('')

  useEffect(() => {
    Promise.all([admin.plans(), fetchAllWines(), editing ? admin.event(id) : null])
      .then(([planResponse, wineList, eventResponse]) => {
        setPlans(planResponse.data)
        setCatalog(wineList)
        if (eventResponse) setForm(fromEvent(eventResponse.data))
        else if (planResponse.data[0]) {
          const plan = planResponse.data[0]
          setForm((current) => ({ ...current, plan_id: plan.id, end_time: addMinutes(current.start_time, plan.duration_minutes) }))
        }
      })
      .catch(setLoadError)
  }, [id, editing])

  if (loadError) return <ErrorState error={loadError} />
  if (!plans || !catalog) return <Loader />

  const plan = plans.find((item) => item.id === Number(form.plan_id))
  const limit = plan?.wine_count ?? 20
  const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }))
  const wineName = (wineId) => catalog.find((wine) => wine.id === wineId)
  const available = catalog.filter((wine) => !form.wines.some((entry) => entry.wine_id === wine.id))

  const updateList = (key, index, patch) =>
    setForm((current) => ({ ...current, [key]: current[key].map((item, i) => (i === index ? { ...item, ...patch } : item)) }))
  const removeFrom = (key, index) => setForm((current) => ({ ...current, [key]: current[key].filter((_, i) => i !== index) }))
  const move = (index, delta) =>
    setForm((current) => {
      const list = [...current.wines]
      const target = index + delta
      if (target < 0 || target >= list.length) return current
      ;[list[index], list[target]] = [list[target], list[index]]
      return { ...current, wines: list }
    })

  const submit = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError(null)
    const body = {
      ...form,
      plan_id: Number(form.plan_id),
      capacity: Number(form.capacity),
      description: form.description.trim() || null,
      wines: form.wines.map((wine) => ({ wine_id: wine.wine_id, note: wine.note.trim() || null })),
      schedule: form.schedule.map((item) => ({ ...item, description: item.description.trim() || null })),
    }
    try {
      const response = editing ? await admin.updateEvent(id, body) : await admin.createEvent(body)
      navigate(`/admin/events/${response.data.id}`)
    } catch (caught) {
      setError(caught)
      setBusy(false)
    }
  }

  const fieldError = (name) => error?.field(name)

  return (
    <form className="admin-form" onSubmit={submit}>
      <BackLink to={editing ? `/admin/events/${id}` : (returnTo ?? '/admin/events')}>{!editing && returnTo ? 'К дегустациям' : 'Назад'}</BackLink>
      <h2>{editing ? 'Изменить мероприятие' : 'Новое мероприятие'}</h2>
      {!editing && <p className="muted">Мероприятие создаётся черновиком. Опубликуйте его, когда программа будет готова.</p>}

      <div className="form-grid">
        <Field label="Тариф" error={fieldError('plan_id')}>
          <select
            value={form.plan_id}
            onChange={(event) => {
              const next = plans.find((item) => item.id === Number(event.target.value))
              setForm((current) => ({
                ...current,
                plan_id: event.target.value,
                end_time: next ? addMinutes(current.start_time, next.duration_minutes) : current.end_time,
              }))
            }}
            required
          >
            {plans.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} — {item.wine_count} {plural(item.wine_count, 'вино', 'вина', 'вин')}, {item.duration_minutes} мин, {formatMoney(item.price)}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Название" error={fieldError('name')}>
          <input value={form.name} onChange={set('name')} required maxLength={255} />
        </Field>
        <Field label="Площадка" error={fieldError('location')}>
          <input value={form.location} onChange={set('location')} required maxLength={255} />
        </Field>
        <Field label="Адрес" error={fieldError('address')}>
          <input value={form.address} onChange={set('address')} required maxLength={500} />
        </Field>
        <Field label="Дата" error={fieldError('event_date')}>
          <input type="date" value={form.event_date} onChange={set('event_date')} required />
        </Field>
        <div className="field-row">
          <Field label="Начало" error={fieldError('start_time')}>
            <input type="time" value={form.start_time} onChange={set('start_time')} required />
          </Field>
          <Field label="Окончание" error={fieldError('end_time')}>
            <input type="time" value={form.end_time} onChange={set('end_time')} required />
          </Field>
        </div>
        <Field label="Вместимость" error={fieldError('capacity')}>
          <input type="number" min="1" max="10000" value={form.capacity} onChange={set('capacity')} required />
        </Field>
        <Field label="Описание" error={fieldError('description')} className="form-grid__wide">
          <textarea rows={3} value={form.description} onChange={set('description')} maxLength={5000} />
        </Field>
      </div>

      <fieldset className="admin-fieldset">
        <legend>
          Программа: {form.wines.length} из {limit} {plural(limit, 'вина', 'вин', 'вин')}
        </legend>
        {fieldError('wines') && <p className="field__error">{fieldError('wines')}</p>}
        <ol className="program-editor">
          {form.wines.map((entry, index) => {
            const wine = wineName(entry.wine_id)
            return (
              <li key={entry.wine_id}>
                <div className="program-editor__head">
                  <strong>
                    {index + 1}. {wine?.name ?? `Вино № ${entry.wine_id}`}
                  </strong>
                  {wine && (
                    <span className="muted">
                      {wineTypeLabel(wine.wine_type)} · {wine.production_year}
                    </span>
                  )}
                  <span className="program-editor__buttons">
                    <button type="button" className="btn btn--ghost btn--small" onClick={() => move(index, -1)} disabled={index === 0} aria-label="Выше">
                      ↑
                    </button>
                    <button type="button" className="btn btn--ghost btn--small" onClick={() => move(index, 1)} disabled={index === form.wines.length - 1} aria-label="Ниже">
                      ↓
                    </button>
                    <button type="button" className="btn btn--ghost btn--small" onClick={() => removeFrom('wines', index)} aria-label="Убрать">
                      ×
                    </button>
                  </span>
                </div>
                <input placeholder="Заметка для участников" value={entry.note} maxLength={1000} onChange={(event) => updateList('wines', index, { note: event.target.value })} />
              </li>
            )
          })}
        </ol>
        {form.wines.length < limit && (
          <div className="inline-add">
            <select value={pick} onChange={(event) => setPick(event.target.value)} aria-label="Вино для программы">
              <option value="">Выберите вино…</option>
              {available.map((wine) => (
                <option key={wine.id} value={wine.id}>
                  {wine.name} ({wineTypeLabel(wine.wine_type)}, {wine.production_year})
                </option>
              ))}
            </select>
            <button
              type="button"
              className="btn btn--outline btn--small"
              disabled={!pick}
              onClick={() => {
                setForm((current) => ({ ...current, wines: [...current.wines, { wine_id: Number(pick), note: '' }] }))
                setPick('')
              }}
            >
              Добавить
            </button>
          </div>
        )}
      </fieldset>

      <fieldset className="admin-fieldset">
        <legend>Расписание</legend>
        {fieldError('schedule') && <p className="field__error">{fieldError('schedule')}</p>}
        {form.schedule.map((item, index) => (
          <div key={index} className="schedule-row">
            <input type="time" value={item.starts_at} required onChange={(event) => updateList('schedule', index, { starts_at: event.target.value })} aria-label="Время" />
            <input placeholder="Что происходит" value={item.title} required maxLength={255} onChange={(event) => updateList('schedule', index, { title: event.target.value })} aria-label="Название" />
            <input placeholder="Подробности" value={item.description} maxLength={1000} onChange={(event) => updateList('schedule', index, { description: event.target.value })} aria-label="Описание" />
            <button type="button" className="btn btn--ghost btn--small" onClick={() => removeFrom('schedule', index)} aria-label="Удалить пункт">
              ×
            </button>
          </div>
        ))}
        <button
          type="button"
          className="btn btn--outline btn--small"
          onClick={() =>
            setForm((current) => ({
              ...current,
              schedule: [...current.schedule, { starts_at: current.schedule.at(-1)?.starts_at ?? current.start_time, title: '', description: '' }],
            }))
          }
        >
          + Пункт расписания
        </button>
      </fieldset>

      {error && <p className="form-error">{error.message}</p>}
      <div className="form-actions">
        <button type="submit" className="btn btn--primary" disabled={busy}>
          {busy ? 'Сохраняем…' : editing ? 'Сохранить' : 'Создать черновик'}
        </button>
      </div>
    </form>
  )
}
