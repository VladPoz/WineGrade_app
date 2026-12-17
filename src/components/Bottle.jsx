import { useId } from 'react'

/** A wine bottle drawn in SVG, colored by the wine's theme; uses the wine's own picture when it has one. */
export function Bottle({ wine, theme, className = '', lying = false }) {
  const id = useId().replace(/:/g, '')
  const { glass, shine, capsule, label, ink } = theme.bottle

  if (wine?.image) {
    return <img className={`bottle bottle--photo ${lying ? 'bottle--lying' : ''} ${className}`} src={wine.image} alt={wine.name} />
  }

  const producer = (wine?.producer ?? '').split(' ').slice(0, 2).join(' ')
  const year = wine?.production_year ?? ''

  return (
    <svg
      className={`bottle ${lying ? 'bottle--lying' : ''} ${className}`}
      viewBox="0 0 120 400"
      role="img"
      aria-label={wine?.name ?? 'Бутылка вина'}
    >
      <defs>
        <linearGradient id={`glass-${id}`} x1="0" x2="1">
          <stop offset="0" stopColor={glass} />
          <stop offset="0.28" stopColor={shine} />
          <stop offset="0.42" stopColor={glass} />
          <stop offset="0.85" stopColor={glass} />
          <stop offset="1" stopColor="#000" stopOpacity="0.55" />
        </linearGradient>
        <linearGradient id={`cap-${id}`} x1="0" x2="1">
          <stop offset="0" stopColor={capsule} />
          <stop offset="0.35" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="0.5" stopColor={capsule} />
          <stop offset="1" stopColor="#000" stopOpacity="0.45" />
        </linearGradient>
        <radialGradient id={`shadow-${id}`}>
          <stop offset="0" stopColor="#000" stopOpacity="0.28" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="60" cy="392" rx="52" ry="7" fill={`url(#shadow-${id})`} />
      <path
        d="M48 8 h24 v92 c0 30 38 48 38 92 v186 c0 8 -5 12 -12 12 h-76 c-7 0 -12 -4 -12 -12 v-186 c0 -44 38 -62 38 -92 z"
        fill={`url(#glass-${id})`}
      />
      <path d="M46 4 h28 v84 h-28 z" fill={`url(#cap-${id})`} rx="3" />
      <rect x="45" y="2" width="30" height="8" rx="3" fill={capsule} />
      <rect x="13" y="232" width="94" height="104" rx="3" fill={label} />
      <rect x="13" y="232" width="94" height="104" rx="3" fill="none" stroke={ink} strokeOpacity="0.25" />
      <text x="60" y="254" textAnchor="middle" fontSize="8" fill={ink} letterSpacing="1.5">
        {year}
      </text>
      <path d="M50 266 h20 l-3 -8 h-14 z" fill={ink} opacity="0.6" />
      <text x="60" y="292" textAnchor="middle" fontSize="13" fontStyle="italic" fontFamily="Georgia, serif" fill={ink}>
        {producer.length > 14 ? `${producer.slice(0, 13)}…` : producer}
      </text>
      <text x="60" y="314" textAnchor="middle" fontSize="7" fill={ink} letterSpacing="1">
        {(wine?.grape_variety ?? '').toUpperCase().slice(0, 18)}
      </text>
      <path d="M20 108 q-2 60 -4 120" stroke="#fff" strokeOpacity="0.18" strokeWidth="5" fill="none" strokeLinecap="round" />
    </svg>
  )
}
