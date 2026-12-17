import { Link } from 'react-router-dom'
import { countryName } from '../lib/format'
import { themeFor, themeStyle, wineTypeLabel } from '../lib/theme'
import { Bottle } from './Bottle'
import { Score } from './ui'

/** A wine in the catalog: the bottle on a plate tinted by the wine type, then the facts in print. */
export function WineCard({ wine, index }) {
  const theme = themeFor(wine.wine_type)
  const origin = [wine.region, countryName(wine.country)].filter(Boolean).join(', ')
  return (
    <Link to={`/wines/${wine.id}`} className="wine-card" style={{ ...themeStyle(theme), '--i': index ?? 0 }}>
      <div className="wine-card__plate">
        <span className="wine-card__year" aria-hidden>
          {wine.production_year}
        </span>
        <Bottle wine={wine} theme={theme} className="wine-card__bottle" />
        <span className="wine-card__type">{wineTypeLabel(wine.wine_type)}</span>
      </div>
      <div className="wine-card__body">
        <p className="wine-card__producer">{wine.producer}</p>
        <h3 className="wine-card__name">{wine.name}</h3>
        <p className="wine-card__origin">
          {origin} · {wine.production_year}
        </p>
        <div className="wine-card__foot">
          <Score value={wine.rating?.average} count={wine.rating?.reviews_count || null} size="sm" />
          <span className="wine-card__grape">{wine.grape_variety}</span>
        </div>
      </div>
    </Link>
  )
}
