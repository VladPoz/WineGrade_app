import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { admin } from '../../api'
import { translate } from '../../api/client'
import { Alert, Badge } from '../../components/ui'
import { BOOKING_STATUS, formatDate, formatDateTime, formatTime, STATUS_TONE } from '../../lib/format'

/** The door check: find a promo code, see whose it is, and let the guest in (the code is then used up). */
export default function AdminDoor() {
  const [params, setParams] = useSearchParams()
  const [code, setCode] = useState(params.get('code') ?? '')
  const [check, setCheck] = useState(null)
  const [error, setError] = useState(null)
  const [admitted, setAdmitted] = useState(null)
  const [busy, setBusy] = useState(false)

  const verify = async (value) => {
    const normalized = value.trim().toUpperCase()
    if (!normalized) return
    setBusy(true)
    setError(null)
    setCheck(null)
    setAdmitted(null)
    try {
      setCheck((await admin.verifyPromo(normalized)).data)
      setParams({ code: normalized }, { replace: true })
    } catch (caught) {
      setError(caught.status === 404 ? 'Такого промокода нет.' : caught.message)
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    const initial = params.get('code')
    if (initial) verify(initial)
    // Only the code from the link is checked automatically.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const admit = async () => {
    setBusy(true)
    setError(null)
    try {
      const response = await admin.confirmAttendance(check.booking.id, check.code)
      setAdmitted({ ...response.data, participant: response.data.participant ?? check.booking.participant, event: response.data.event ?? check.booking.event })
      setCheck(null)
      setCode('')
      setParams({}, { replace: true })
    } catch (caught) {
      setError(caught.message)
    } finally {
      setBusy(false)
    }
  }

  const booking = check?.booking

  return (
    <>
      <h2>Вход по промокоду</h2>
      <form
        className="door-form"
        onSubmit={(event) => {
          event.preventDefault()
          verify(code)
        }}
      >
        <input
          value={code}
          onChange={(event) => setCode(event.target.value)}
          placeholder="VG-XXXXXXXXXX"
          aria-label="Промокод"
          autoFocus
          autoComplete="off"
          spellCheck={false}
        />
        <button type="submit" className="btn btn--primary" disabled={busy || !code.trim()}>
          Проверить
        </button>
      </form>

      {error && <Alert kind="error">{error}</Alert>}

      {admitted && (
        <Alert kind="success">
          Гость <strong>{admitted.participant?.login}</strong> отмечен на мероприятии «{admitted.event?.name}». Промокод погашен.
        </Alert>
      )}

      {check && (
        <section className={`admin-card door-result ${check.valid ? 'door-result--valid' : 'door-result--invalid'}`}>
          <p className="door-result__verdict">{check.valid ? 'Промокод действителен' : 'Пропустить нельзя'}</p>
          {check.reason && <p>{translate(check.reason)}</p>}
          <p className="promo">{check.code}</p>
          <dl className="spec-list spec-list--admin">
            <div>
              <dt>Гость</dt>
              <dd>
                {booking.participant?.login} ({booking.participant?.email})
              </dd>
            </div>
            {booking.event && (
              <div>
                <dt>Мероприятие</dt>
                <dd>
                  <Link to={`/admin/events/${booking.event.id}`}>{booking.event.name}</Link>, {formatDate(booking.event.event_date)},{' '}
                  {formatTime(booking.event.start_time)}
                </dd>
              </div>
            )}
            <div>
              <dt>Бронирование</dt>
              <dd>
                № {booking.id} <Badge tone={STATUS_TONE[booking.status]}>{BOOKING_STATUS[booking.status]}</Badge>
              </dd>
            </div>
            {check.used_at && (
              <div>
                <dt>Использован</dt>
                <dd>{formatDateTime(check.used_at)}</dd>
              </div>
            )}
          </dl>
          {check.valid && (
            <button type="button" className="btn btn--primary btn--wide" onClick={admit} disabled={busy}>
              Подтвердить посещение
            </button>
          )}
        </section>
      )}
    </>
  )
}
