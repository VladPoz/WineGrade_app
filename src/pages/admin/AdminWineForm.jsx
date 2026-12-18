import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { admin, wines as winesApi } from '../../api'
import { Bottle } from '../../components/Bottle'
import { BackLink, ErrorState, Field, Loader } from '../../components/ui'
import { themeFor, wineTypeLabel } from '../../lib/theme'

const WINE_TYPES = ['Red', 'White', 'Rosé', 'Sparkling']

const blank = {
  name: '',
  description: '',
  producer: '',
  country: '',
  region: '',
  production_year: new Date().getFullYear() - 2,
  wine_type: 'Red',
  grape_variety: '',
  alcohol_percentage: '12.5',
  image: '',
}

const fromWine = (wine) => ({
  name: wine.name,
  description: wine.description ?? '',
  producer: wine.producer,
  country: wine.country,
  region: wine.region ?? '',
  production_year: wine.production_year,
  wine_type: wine.wine_type,
  grape_variety: wine.grape_variety,
  alcohol_percentage: String(Number(wine.alcohol_percentage)),
  image: wine.image ?? '',
})

/** Create (`/admin/wines/new`) or edit (`/admin/wines/:id/edit`) a wine. The routes sit behind `RequireAuth admin`. */
export default function AdminWineForm() {
  const { id } = useParams()
  const editing = Boolean(id)
  const navigate = useNavigate()
  const location = useLocation()
  // Opened from the public catalog: go back there after saving.
  const returnTo = location.state?.returnTo
  const [form, setForm] = useState(editing ? null : blank)
  const [loadError, setLoadError] = useState(null)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  // The chosen file and its object URL for the preview; the URL is released when the choice changes.
  const [photo, setPhoto] = useState(null)

  useEffect(() => {
    if (!editing) return
    winesApi
      .show(id)
      .then((response) => setForm(fromWine(response.data)))
      .catch(setLoadError)
  }, [id, editing])

  useEffect(() => () => photo && URL.revokeObjectURL(photo.url), [photo])

  if (loadError) return <ErrorState error={loadError} />
  if (!form) return <Loader />

  const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }))
  const theme = themeFor(form.wine_type)

  const submit = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError(null)
    // Multipart so the photo can travel with the fields. Empty text becomes null on the server.
    const body = new FormData()
    const fields = {
      name: form.name,
      description: form.description.trim(),
      producer: form.producer,
      country: form.country,
      region: form.region.trim(),
      production_year: form.production_year,
      wine_type: form.wine_type,
      grape_variety: form.grape_variety,
      alcohol_percentage: form.alcohol_percentage,
    }
    Object.entries(fields).forEach(([key, value]) => body.append(key, value ?? ''))
    if (photo) body.append('image', photo.file)
    try {
      const response = editing ? await admin.updateWine(id, body) : await admin.createWine(body)
      const wine = response.data
      if (returnTo) {
        navigate(editing ? returnTo : `/wines/${wine.id}`)
        return
      }
      navigate('/admin/wines', {
        state: { flash: editing ? `Изменения в «${wine.name}» сохранены.` : `Вино «${wine.name}» добавлено.` },
      })
    } catch (caught) {
      setError(caught)
      setBusy(false)
    }
  }

  return (
    <form className="admin-form" onSubmit={submit}>
      <BackLink to={returnTo ?? '/admin/wines'}>{returnTo ? 'В каталог' : 'Все вина'}</BackLink>
      <h2>{editing ? `Изменить «${form.name || 'вино'}»` : 'Новое вино'}</h2>

      <div className="wine-editor">
        <div className="admin-card">
          <div className="form-grid">
            <Field label="Название" error={error?.field('name')}>
              <input value={form.name} onChange={set('name')} required maxLength={255} autoFocus={!editing} />
            </Field>
            <Field label="Производитель" hint="Новый производитель создастся автоматически" error={error?.field('producer')}>
              <input value={form.producer} onChange={set('producer')} required maxLength={255} />
            </Field>
            <Field label="Тип" error={error?.field('wine_type')} className="form-grid__wide">
              <div className="segmented" role="radiogroup" aria-label="Тип вина">
                {WINE_TYPES.map((type) => {
                  const typeTheme = themeFor(type)
                  const active = wineTypeLabel(form.wine_type) === wineTypeLabel(type)
                  return (
                    <button
                      key={type}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      className={`segmented__item ${active ? 'is-active' : ''}`}
                      style={{ '--dot': typeTheme.accent }}
                      onClick={() => setForm((current) => ({ ...current, wine_type: type }))}
                    >
                      {wineTypeLabel(type)}
                    </button>
                  )
                })}
              </div>
            </Field>
            <Field label="Сорт винограда" error={error?.field('grape_variety')}>
              <input value={form.grape_variety} onChange={set('grape_variety')} required maxLength={100} />
            </Field>
            <Field label="Страна" hint="Например, France или Россия" error={error?.field('country')}>
              <input value={form.country} onChange={set('country')} required maxLength={100} />
            </Field>
            <Field label="Регион" error={error?.field('region')}>
              <input value={form.region} onChange={set('region')} maxLength={100} />
            </Field>
            <div className="field-row">
              <Field label="Год" error={error?.field('production_year')}>
                <input type="number" min="1800" max="2100" value={form.production_year} onChange={set('production_year')} required />
              </Field>
              <Field label="Алкоголь, %" error={error?.field('alcohol_percentage')}>
                <input type="number" min="0" max="100" step="0.1" value={form.alcohol_percentage} onChange={set('alcohol_percentage')} required />
              </Field>
            </div>
            <Field label="Фото бутылки" hint="Необязательно: без фото бутылка рисуется по типу вина" error={error?.field('image')}>
              <input type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/bmp" onChange={(event) => {
                const file = event.target.files[0]
                setPhoto(file ? { file, url: URL.createObjectURL(file) } : null)
              }} />
            </Field>
            <Field label="Описание" error={error?.field('description')} className="form-grid__wide">
              <textarea rows={4} value={form.description} onChange={set('description')} maxLength={5000} />
            </Field>
          </div>
        </div>

        <aside className="wine-preview" aria-label="Предпросмотр" style={{ '--type-accent': theme.accent, '--type-tint': theme.tint }}>
          <div className="wine-preview__stage" key={theme.key}>
            <Bottle
              wine={{
                name: form.name || 'Новое вино',
                producer: form.producer || 'WineGrade',
                production_year: form.production_year,
                grape_variety: form.grape_variety,
                image: photo?.url ?? (form.image || null),
              }}
              theme={theme}
            />
          </div>
          <p className="wine-preview__name">{form.name || 'Название вина'}</p>
          <p className="muted">
            {wineTypeLabel(form.wine_type)} · {form.production_year || '—'}
          </p>
        </aside>
      </div>

      {error && <p className="form-error">{error.message}</p>}
      <div className="form-actions">
        <button type="submit" className="btn btn--primary" disabled={busy}>
          {busy ? 'Сохраняем…' : editing ? 'Сохранить' : 'Добавить вино'}
        </button>
        <button type="button" className="btn btn--ghost" onClick={() => navigate(returnTo ?? '/admin/wines')}>
          Отмена
        </button>
      </div>
    </form>
  )
}
