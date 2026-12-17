import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { tasting } from '../api'
import { Bottle } from '../components/Bottle'
import { BackLink, ErrorState, Field, Loader, RatingBar, ScoreInput } from '../components/ui'
import { formatDateTime, formatScore } from '../lib/format'
import { themeFor, themeStyle, wineTypeLabel } from '../lib/theme'
import { useResource } from '../lib/useResource'

const CRITERIA = [
  ['taste', 'Вкус'],
  ['aroma', 'Аромат'],
  ['color', 'Цвет'],
]

/** Opened from the QR code on a bottle: the participant rates the wine they just tasted. */
export default function Tasting() {
  const { token } = useParams()
  const { data: form, error, loading, reload } = useResource(() => tasting.scan(token), [token])
  const [scores, setScores] = useState({ taste: 0, aroma: 0, color: 0 })
  const [comment, setComment] = useState('')
  const [submitError, setSubmitError] = useState(null)
  const [result, setResult] = useState(null)
  const [busy, setBusy] = useState(false)

  if (loading && !form) return <Loader />

  if (error) {
    return (
      <main className="page page--narrow">
        <BackLink to="/profile">В профиль</BackLink>
        <p className="eyebrow">Оценка вина</p>
        <h1 className="receipt__title">Оценить не получится</h1>
        <ErrorState error={error} onRetry={error.status >= 500 || error.status === 0 ? reload : undefined} />
      </main>
    )
  }

  const { wine, event } = form
  const theme = themeFor(wine.wine_type)
  const complete = CRITERIA.every(([key]) => scores[key] > 0)
  const overall = complete ? (scores.taste + scores.aroma + scores.color) / 3 : null

  const submit = async (submitEvent) => {
    submitEvent.preventDefault()
    setBusy(true)
    setSubmitError(null)
    try {
      const response = await tasting.review(token, { ...scores, comment: comment.trim() || null })
      setResult(response.data)
    } catch (caught) {
      setSubmitError(caught)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="page tasting" style={themeStyle(theme)}>
      <aside className="tasting__wine">
        <Bottle wine={wine} theme={theme} className="tasting__bottle" />
        <p className="eyebrow">
          {wineTypeLabel(wine.wine_type)} · {wine.production_year}
        </p>
        <h1 className="tasting__name">{wine.name}</h1>
        <p className="muted">
          {wine.producer} · {event.name}
        </p>
      </aside>

      <div className="tasting__form">

        {result ? (
          <section className="thanks">
            <h2 className="section-title">
              Спасибо за <em>оценку</em>
            </h2>
            <p className="big-score">
              {formatScore(result.review.overall_score)}
              <span>/ 5</span>
            </p>
            <p className="muted">Ваша общая оценка — среднее вкуса, аромата и цвета.</p>
            <h3>Рейтинг вина сейчас</h3>
            <RatingBar label="Общий" value={result.wine_rating.average} />
            <RatingBar label="Вкус" value={result.wine_rating.taste} />
            <RatingBar label="Аромат" value={result.wine_rating.aroma} />
            <RatingBar label="Цвет" value={result.wine_rating.color} />
            <div className="form-actions">
              <Link to={`/wines/${wine.id}`} className="btn btn--primary">
                Карточка вина
              </Link>
              <Link to="/profile" className="btn btn--ghost">
                В профиль
              </Link>
            </div>
          </section>
        ) : (
          <form className="review-form" onSubmit={submit}>
            <p className="eyebrow">Дегустационный лист</p>
            <h2 className="section-title">
              Ваша <em>оценка</em>
            </h2>
            {CRITERIA.map(([key, label]) => (
              <ScoreInput
                key={key}
                name={key}
                label={label}
                value={scores[key]}
                onChange={(value) => setScores((current) => ({ ...current, [key]: value }))}
              />
            ))}
            <p className="review-form__overall">
              Общая оценка: <strong>{overall == null ? '—' : formatScore(Math.round(overall * 100) / 100)}</strong>
            </p>
            <Field label="Комментарий (необязательно)" error={submitError?.field('comment')}>
              <textarea value={comment} onChange={(changeEvent) => setComment(changeEvent.target.value)} maxLength={2000} rows={4} placeholder="Что запомнилось?" />
            </Field>
            {submitError && <p className="form-error">{submitError.message}</p>}
            <button type="submit" className="btn btn--primary btn--wide btn--large" disabled={!complete || busy}>
              {busy ? 'Отправляем…' : 'Отправить оценку'}
            </button>
            {form.reviews_close_at && <p className="muted small">Оценки принимаются до {formatDateTime(form.reviews_close_at)}.</p>}
          </form>
        )}
      </div>
    </main>
  )
}
