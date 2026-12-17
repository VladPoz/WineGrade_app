import { del, get, post, put } from './client'

export const auth = {
  register: (body) => post('/auth/register', body),
  login: (body) => post('/auth/login', body),
  logout: () => post('/auth/logout'),
  me: () => get('/auth/me'),
}

export const profile = {
  show: () => get('/profile'),
  statistics: () => get('/profile/statistics'),
  favorites: () => get('/profile/favorites'),
  addFavorite: (wineId) => post(`/profile/favorites/${wineId}`),
  removeFavorite: (wineId) => del(`/profile/favorites/${wineId}`),
  cards: () => get('/profile/cards'),
  addCard: (body) => post('/profile/cards', body),
  removeCard: (id) => del(`/profile/cards/${id}`),
  bookings: (params) => get('/profile/bookings', params),
}

export const wines = {
  list: (params) => get('/wines', params),
  show: (id) => get(`/wines/${id}`),
}

export async function fetchAllWines() {
  const all = []
  for (let page = 1; ; page++) {
    const response = await wines.list({ page, per_page: 50 })
    all.push(...response.data)
    if (page >= response.last_page) return all
  }
}

export const plans = {
  list: () => get('/plans'),
}

export const events = {
  list: (params) => get('/events', params),
  show: (id) => get(`/events/${id}`),
  qr: (id) => get(`/events/${id}/qr`),
  scan: (token) => get(`/events/scan/${token}`),
  wineQr: (eventId, wineId) => get(`/events/${eventId}/wines/${wineId}/qr`),
}

export const bookings = {
  create: (body) => post('/bookings', body),
  show: (id) => get(`/bookings/${id}`),
  cancel: (id) => post(`/bookings/${id}/cancel`),
}

export const tasting = {
  scan: (token) => get(`/tasting/scan/${token}`),
  form: (token) => get(`/tasting/${token}/review`),
  review: (token, body) => post(`/tasting/${token}/review`, body),
}

export const admin = {
  createWine: (body) => post('/admin/wines', body),
  updateWine: (id, body) => put(`/admin/wines/${id}`, body),
  deleteWine: (id) => del(`/admin/wines/${id}`),
  wineReviews: (id, params) => get(`/admin/wines/${id}/reviews`, params),

  plans: () => get('/admin/plans'),
  createPlan: (body) => post('/admin/plans', body),
  updatePlan: (id, body) => put(`/admin/plans/${id}`, body),

  events: (params) => get('/admin/events', params),
  event: (id) => get(`/admin/events/${id}`),
  createEvent: (body) => post('/admin/events', body),
  updateEvent: (id, body) => put(`/admin/events/${id}`, body),
  deleteEvent: (id) => del(`/admin/events/${id}`),
  publishEvent: (id) => post(`/admin/events/${id}/publish`),
  completeEvent: (id) => post(`/admin/events/${id}/complete`),
  cancelEvent: (id) => post(`/admin/events/${id}/cancel`),
  eventStatistics: (id) => get(`/admin/events/${id}/statistics`),

  bookings: (params) => get('/admin/bookings', params),
  confirmAttendance: (id, code) => post(`/admin/bookings/${id}/attendance`, { code }),
  verifyPromo: (code) => post('/admin/promo-codes/verify', { code }),

  payments: (params) => get('/admin/payments', params),
}
