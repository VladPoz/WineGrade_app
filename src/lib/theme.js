// Muted, editorial accents per wine type. The bottle palette tints the placeholder for wines without a photo.
const THEMES = {
  red: {
    key: 'red',
    label: 'Красное',
    accent: '#6e1e2d',
    tint: '#efe2dc',
    bottle: { glass: '#1d0b0e', shine: '#5a2a30', capsule: '#7a1f2c', label: '#f3ead9', ink: '#5a1a24' },
  },
  white: {
    key: 'white',
    label: 'Белое',
    accent: '#9a8443',
    tint: '#f1ead4',
    bottle: { glass: '#c7bf7a', shine: '#f1ecc4', capsule: '#b29a55', label: '#f8f3e2', ink: '#5d5222' },
  },
  rose: {
    key: 'rose',
    label: 'Розовое',
    accent: '#b4606a',
    tint: '#f3e1dc',
    bottle: { glass: '#e7a594', shine: '#fbe0d6', capsule: '#c98378', label: '#fbf0e8', ink: '#8c3a35' },
  },
  sparkling: {
    key: 'sparkling',
    label: 'Игристое',
    accent: '#a07c3f',
    tint: '#efe6d3',
    bottle: { glass: '#2c3a22', shine: '#6a7b4b', capsule: '#c9a960', label: '#f6efd9', ink: '#6b531a' },
  },
}

const ALIASES = {
  red: 'red',
  'красное': 'red',
  white: 'white',
  'белое': 'white',
  rose: 'rose',
  'rosé': 'rose',
  'розовое': 'rose',
  sparkling: 'sparkling',
  'игристое': 'sparkling',
  champagne: 'sparkling',
}

/** The API names wine types in English; these are the values a new wine can take. */
export const WINE_TYPES = [
  { value: 'Red', key: 'red', label: 'Красное' },
  { value: 'White', key: 'white', label: 'Белое' },
  { value: 'Rosé', key: 'rose', label: 'Розовое' },
  { value: 'Sparkling', key: 'sparkling', label: 'Игристое' },
]

export const typeKey = (wineType) => ALIASES[String(wineType ?? '').trim().toLowerCase()] ?? null

export function themeFor(wineType) {
  return THEMES[typeKey(wineType)] ?? THEMES.red
}

export function wineTypeLabel(wineType) {
  const key = typeKey(wineType)
  return key ? THEMES[key].label : wineType
}

/** CSS variables that tint a block in the colors of a wine type. */
export function themeStyle(theme) {
  return { '--type-accent': theme.accent, '--type-tint': theme.tint }
}
