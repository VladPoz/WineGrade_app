/** A wine's bottle photo from the backend; without one, a plain placeholder in the wine type's color. */
export function Bottle({ wine, theme, className = '', lying = false }) {
  const classes = `bottle ${lying ? 'bottle--lying' : ''} ${className}`

  if (wine?.image) {
    return <img className={`${classes} bottle--photo`} src={wine.image} alt={wine.name} />
  }

  return (
    <div
      className={`${classes} bottle--empty`}
      style={{ '--bottle-tint': theme.bottle.glass }}
      role="img"
      aria-label={wine?.name ?? 'Бутылка вина'}
    />
  )
}
