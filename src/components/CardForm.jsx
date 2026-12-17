import { useState } from 'react'
import { profile } from '../api'
import { Field } from './ui'

const TEST_CARDS = [
  ['4242 4242 4242 4242', 'Visa — оплата проходит'],
  ['5555 5555 5555 4444', 'Mastercard — оплата проходит'],
  ['2200 0000 0000 0004', 'МИР — оплата проходит'],
  ['4000 0000 0000 0002', 'Visa — оплата отклоняется'],
]

/** Adds a demo card: only test numbers are accepted, and no CVV is ever asked for. */
export function CardForm({ onAdded, onCancel, className = '' }) {
  const [year] = useState(() => new Date().getFullYear())
  const [form, setForm] = useState(() => ({ number: TEST_CARDS[0][0], holder_name: '', exp_month: 12, exp_year: year + 3 }))
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }))

  const submit = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const response = await profile.addCard({
        ...form,
        exp_month: Number(form.exp_month),
        exp_year: Number(form.exp_year),
      })
      onAdded(response.data)
    } catch (caught) {
      setError(caught)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className={`card-form ${className}`} onSubmit={submit}>
      <Field label="Тестовый номер карты" error={error?.field('number')}>
        <select value={form.number} onChange={set('number')}>
          {TEST_CARDS.map(([number, label]) => (
            <option key={number} value={number}>
              {number} · {label}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Имя владельца" error={error?.field('holder_name')}>
        <input value={form.holder_name} onChange={set('holder_name')} placeholder="IVAN PETROV" required minLength={2} maxLength={100} />
      </Field>
      <div className="field-row">
        <Field label="Месяц" error={error?.field('exp_month')}>
          <input type="number" min="1" max="12" value={form.exp_month} onChange={set('exp_month')} required />
        </Field>
        <Field label="Год" error={error?.field('exp_year')}>
          <input type="number" min={year} max="2100" value={form.exp_year} onChange={set('exp_year')} required />
        </Field>
      </div>
      {error && !Object.keys(error.errors).length && <p className="form-error">{error.message}</p>}
      <div className="form-actions">
        <button type="submit" className="btn btn--primary" disabled={busy}>
          {busy ? 'Сохраняем…' : 'Добавить карту'}
        </button>
        {onCancel && (
          <button type="button" className="btn btn--ghost" onClick={onCancel}>
            Отмена
          </button>
        )}
      </div>
    </form>
  )
}
