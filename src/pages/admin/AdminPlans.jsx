import { useState } from 'react'
import { admin } from '../../api'
import { Alert, ErrorState, Field, Loader } from '../../components/ui'
import { formatMoney, plural } from '../../lib/format'
import { useResource } from '../../lib/useResource'

function PlanForm({ plan, onSaved, onCancel }) {
  const [form, setForm] = useState(
    plan
      ? { name: plan.name, wine_count: plan.wine_count, duration_minutes: plan.duration_minutes, program: plan.program, price: Number(plan.price) }
      : { name: '', wine_count: 3, duration_minutes: 60, program: '', price: 15000 },
  )
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }))

  const submit = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError(null)
    const body = {
      ...form,
      wine_count: Number(form.wine_count),
      duration_minutes: Number(form.duration_minutes),
      price: Number(form.price),
    }
    try {
      const response = plan ? await admin.updatePlan(plan.id, body) : await admin.createPlan(body)
      onSaved(response.data)
    } catch (caught) {
      setError(caught)
      setBusy(false)
    }
  }

  return (
    <form className="admin-form plan-form" onSubmit={submit}>
      <div className="form-grid">
        <Field label="Название" error={error?.field('name')}>
          <input value={form.name} onChange={set('name')} required maxLength={50} />
        </Field>
        <Field label="Цена, ₸" error={error?.field('price')}>
          <input type="number" min="0" step="1" value={form.price} onChange={set('price')} required />
        </Field>
        <Field label="Вин в программе" error={error?.field('wine_count')}>
          <input type="number" min="1" max="20" value={form.wine_count} onChange={set('wine_count')} required />
        </Field>
        <Field label="Длительность, мин" error={error?.field('duration_minutes')}>
          <input type="number" min="15" max="600" value={form.duration_minutes} onChange={set('duration_minutes')} required />
        </Field>
        <Field label="Программа" error={error?.field('program')} className="form-grid__wide">
          <textarea rows={2} value={form.program} onChange={set('program')} required />
        </Field>
      </div>
      {error && <p className="form-error">{error.message}</p>}
      <div className="form-actions">
        <button type="submit" className="btn btn--primary" disabled={busy}>
          {busy ? 'Сохраняем…' : 'Сохранить'}
        </button>
        <button type="button" className="btn btn--ghost" onClick={onCancel}>
          Отмена
        </button>
      </div>
    </form>
  )
}

export default function AdminPlans() {
  const { data, error, loading, reload } = useResource(() => admin.plans(), [])
  const [editing, setEditing] = useState(null)
  const [message, setMessage] = useState(null)

  if (loading && !data) return <Loader />
  if (error) return <ErrorState error={error} onRetry={reload} />

  const saved = (plan) => {
    setEditing(null)
    setMessage(`Тариф ${plan.name} сохранён.`)
    reload()
  }

  return (
    <>
      <div className="admin-toolbar">
        <h2>Тарифы</h2>
        <button type="button" className="btn btn--primary" onClick={() => setEditing('new')}>
          + Новый тариф
        </button>
      </div>
      {message && <Alert kind="success" onClose={() => setMessage(null)}>{message}</Alert>}
      <p className="muted">Изменение цены влияет на новые бронирования; уже оплаченные остаются по старой цене.</p>

      {editing === 'new' && (
        <section className="admin-card">
          <h3>Новый тариф</h3>
          <PlanForm onSaved={saved} onCancel={() => setEditing(null)} />
        </section>
      )}

      <div className="plan-grid">
        {data.map((plan) =>
          editing?.id === plan.id ? (
            <section key={plan.id} className="admin-card">
              <h3>{plan.name}</h3>
              <PlanForm plan={plan} onSaved={saved} onCancel={() => setEditing(null)} />
            </section>
          ) : (
            <section key={plan.id} className="admin-card plan-card">
              <h3>{plan.name}</h3>
              <p className="plan-card__price">{formatMoney(plan.price)}</p>
              <p className="muted">
                {plan.wine_count} {plural(plan.wine_count, 'вино', 'вина', 'вин')} · {plan.duration_minutes} мин
              </p>
              <p>{plan.program}</p>
              <button type="button" className="btn btn--outline btn--small" onClick={() => setEditing(plan)}>
                Изменить
              </button>
            </section>
          ),
        )}
      </div>
    </>
  )
}
