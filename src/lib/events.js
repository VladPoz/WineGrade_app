import { EVENT_STATUS, formatMoney, plural } from './format'

export const priceLabel = (price) => (Number(price) > 0 ? formatMoney(price) : 'Бесплатно')

export function placesLabel(event) {
  if (event.status !== 'published') return EVENT_STATUS[event.status]
  if (event.available_places === 0) return 'Мест нет'
  return `${event.available_places} ${plural(event.available_places, 'место', 'места', 'мест')} из ${event.capacity}`
}
