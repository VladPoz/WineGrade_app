// Photographs live in /public/images (Unsplash, free licence). Events have no pictures of their
// own in the API, so each gets one picked steadily by plan and id.
export const PHOTOS = {
  heroGlass: '/images/hero-glass.webp',
  vineyardSunset: '/images/vineyard-sunset.webp',
  vineyardField: '/images/vineyard-field.webp',
  vineyardLake: '/images/vineyard-lake.webp',
  cellar: '/images/cellar.webp',
  bottlesShelf: '/images/bottles-shelf.webp',
  grapesHands: '/images/grapes-hands.webp',
  toast: '/images/toast.webp',
  pourSunset: '/images/pour-sunset.webp',
  pourRed: '/images/pour-red.webp',
  rosePour: '/images/rose-pour.webp',
  glassesRows: '/images/glasses-rows.webp',
  picnic: '/images/picnic.webp',
  flight: '/images/flight.webp',
}

const BY_PLAN = {
  basic: [PHOTOS.flight, PHOTOS.picnic, PHOTOS.rosePour],
  standard: [PHOTOS.pourRed, PHOTOS.pourSunset, PHOTOS.toast],
  premium: [PHOTOS.cellar, PHOTOS.glassesRows, PHOTOS.vineyardLake],
}

const ALL = Object.values(BY_PLAN).flat()

export function eventPhoto(event) {
  const pool = BY_PLAN[String(event?.plan?.name ?? '').toLowerCase()] ?? ALL
  return pool[Math.abs(Number(event?.id ?? 0)) % pool.length]
}

export function planPhoto(name) {
  return (BY_PLAN[String(name ?? '').toLowerCase()] ?? ALL)[0]
}
