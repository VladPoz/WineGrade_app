const money = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'KZT', maximumFractionDigits: 0 })
const date = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })
const shortDate = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' })
const weekday = new Intl.DateTimeFormat('ru-RU', { weekday: 'long' })
const dateTime = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium', timeStyle: 'short' })

export const formatMoney = (value) => money.format(Number(value ?? 0))

// Event dates come as plain "YYYY-MM-DD": parse them as local dates, not UTC.
const localDate = (value) => {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export const formatDate = (value) => (value ? date.format(localDate(value)) : '—')
export const formatShortDate = (value) => (value ? shortDate.format(localDate(value)) : '—')
export const formatWeekday = (value) => (value ? weekday.format(localDate(value)) : '')
export const formatDateTime = (value) => (value ? dateTime.format(new Date(value)) : '—')
export const formatTime = (value) => (value ? value.slice(0, 5) : '—')
export const formatScore = (value) => (value == null ? '—' : Number(value).toFixed(2).replace(/\.?0+$/, ''))

export const plural = (count, one, few, many) => {
  const mod10 = count % 10
  const mod100 = count % 100
  if (mod10 === 1 && mod100 !== 11) return one
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few
  return many
}

export const EVENT_STATUS = {
  draft: 'Черновик',
  published: 'Открыта запись',
  completed: 'Завершено',
  cancelled: 'Отменено',
}

export const BOOKING_STATUS = {
  pending: 'Ожидает оплаты',
  confirmed: 'Подтверждено',
  cancelled: 'Отменено',
  attended: 'Посещено',
}

export const STATUS_TONE = {
  draft: 'neutral',
  published: 'success',
  completed: 'info',
  cancelled: 'danger',
  pending: 'warning',
  confirmed: 'success',
  attended: 'info',
  simulated: 'success',
  failed: 'danger',
}

export const PAYMENT_STATUS = {
  simulated: 'Проведён (демо)',
  failed: 'Отклонён',
}

const COUNTRIES = {
  Spain: 'Испания',
  France: 'Франция',
  'New Zealand': 'Новая Зеландия',
  Georgia: 'Грузия',
  Russia: 'Россия',
  Italy: 'Италия',
  Germany: 'Германия',
  Portugal: 'Португалия',
  Argentina: 'Аргентина',
  Chile: 'Чили',
  Australia: 'Австралия',
  USA: 'США',
  'South Africa': 'ЮАР',
  Austria: 'Австрия',
}

export const countryName = (value) => COUNTRIES[value] ?? value
