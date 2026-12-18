import axios from 'axios'

const TOKEN_KEY = 'vinograde.token'

export const API_URL = import.meta.env.VITE_API_URL ?? 'http://127.0.0.1:8000/api'

export const tokenStorage = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

export const client = axios.create({
  baseURL: API_URL,
  headers: { Accept: 'application/json' },
})

client.interceptors.request.use((config) => {
  const token = tokenStorage.get()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

const unauthorizedListeners = new Set()

export function onUnauthorized(listener) {
  unauthorizedListeners.add(listener)
  return () => unauthorizedListeners.delete(listener)
}

client.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && tokenStorage.get()) {
      tokenStorage.clear()
      unauthorizedListeners.forEach((listener) => listener())
    }
    return Promise.reject(new ApiError(error))
  },
)

// The API answers in English; the interface speaks Russian.
const TRANSLATIONS = {
  'These credentials do not match our records.': 'Неверный email или пароль.',
  'Too many requests.': 'Слишком много запросов. Попробуйте чуть позже.',
  'Unauthenticated.': 'Войдите в аккаунт, чтобы продолжить.',
  'You already have an active booking for this event.': 'У вас уже есть активное бронирование на это мероприятие.',
  'Only pending or confirmed bookings can be cancelled.': 'Отменить можно только ожидающее или подтверждённое бронирование.',
  "Bookings for a completed event can't be cancelled.": 'Бронирование завершённого мероприятия отменить нельзя.',
  "The event isn't open for booking.": 'Бронирование на это мероприятие закрыто.',
  'The event has already taken place.': 'Мероприятие уже прошло.',
  'The event has been cancelled.': 'Мероприятие отменено.',
  'There are no places left for this event.': 'Свободных мест не осталось.',
  "This QR code doesn't belong to the event's program.": 'Этот QR-код не относится к программе мероприятия.',
  'Wines can be reviewed once the event is completed.': 'Оценить вино можно после завершения мероприятия.',
  'You have already reviewed this wine at this event.': 'Вы уже оценили это вино на этом мероприятии.',
  'The review period for this event has ended.': 'Время для оценки вин этого мероприятия истекло.',
  'The booking has no promo code.': 'У бронирования нет промокода.',
  'Only draft events can be published.': 'Опубликовать можно только черновик.',
  'Only published events can be completed.': 'Завершить можно только опубликованное мероприятие.',
  'Only draft or published events can be cancelled.': 'Отменить можно только черновик или опубликованное мероприятие.',
  'The demo payment was declined, so the booking was cancelled.': 'Тестовая карта отклонила оплату, поэтому бронирование отменено.',
  'The demo card declined the simulated payment.': 'Тестовая карта отклонила демо-платёж.',
  'The selected card is invalid.': 'Выбранная карта недоступна.',
  'A demo card is required to book a paid event.': 'Для платной дегустации нужна тестовая карта.',
  'Only demo test card numbers are accepted, such as 4242 4242 4242 4242.': 'Принимаются только тестовые номера карт, например 4242 4242 4242 4242.',
  'The card has expired.': 'Срок действия карты истёк.',
  "The promo code doesn't belong to this booking.": 'Промокод относится к другому бронированию.',
  "An event in the past can't be published.": 'Нельзя опубликовать мероприятие в прошлом.',
  'The end time must be after the start time.': 'Время окончания должно быть позже начала.',
  'Each wine may appear on the program only once.': 'Каждое вино можно добавить в программу только один раз.',
  'The promo code has already been used.': 'Промокод уже использован.',
  "The booking isn't confirmed.": 'Бронирование не подтверждено.',
  "The event hasn't been published.": 'Мероприятие ещё не опубликовано.',
}

const PATTERNS = [
  [/^The (.+) field is required\.$/, () => 'Заполните обязательные поля.'],
  [/^The image field must be an image\.$/, () => 'Загрузите фото в формате JPEG, PNG, WebP, GIF или BMP.'],
  [/^The image field must not be greater than \d+ kilobytes\.$/, () => 'Фото должно быть не больше 5 МБ.'],
  [/^The email has already been taken\.$/, () => 'Этот email уже зарегистрирован. Попробуйте войти.'],
  [/^The login has already been taken\.$/, () => 'Этот логин уже занят.'],
  [/^The (.+) has already been taken\.$/, () => 'Такое значение уже занято.'],
  [/^The capacity can't be lower than the (\d+) places already booked\.$/, (n) => `Вместимость не может быть меньше уже забронированных мест (${n}).`],
  [/^The (.+) plan includes at most (\d+) wines\.$/, (plan, n) => `Тариф ${plan} включает не больше ${n} вин.`],
  [/^The (.+) plan needs exactly (\d+) wines, but the event has (\d+)\.$/, (plan, n, has) => `Для тарифа ${plan} нужно ровно ${n} вин, а в программе ${has}.`],
  [/^A published (.+) event needs exactly (\d+) wines\.$/, (plan, n) => `Для мероприятия по тарифу ${plan} нужно ровно ${n} вин.`],
]

export function translate(message) {
  if (!message) return message
  if (TRANSLATIONS[message]) return TRANSLATIONS[message]
  for (const [pattern, render] of PATTERNS) {
    const match = message.match(pattern)
    if (match) return render(...match.slice(1))
  }
  return message
}

export class ApiError extends Error {
  constructor(error) {
    const body = error.response?.data
    const status = error.response?.status ?? 0
    const fallback = status === 0 ? 'Нет связи с сервером. Проверьте, что API запущен.' : 'Что-то пошло не так.'
    super(translate(body?.message) || fallback)
    this.name = 'ApiError'
    this.status = status
    this.errors = body?.errors ?? {}
    this.data = body?.data
  }

  field(name) {
    return this.errors[name]?.map(translate).join(' ')
  }
}

const unwrap = (response) => response.data

export const get = (url, params) => client.get(url, { params }).then(unwrap)
export const post = (url, body) => client.post(url, body).then(unwrap)
export const put = (url, body) => client.put(url, body).then(unwrap)
export const del = (url) => client.delete(url).then(unwrap)
