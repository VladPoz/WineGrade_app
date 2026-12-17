const KEY = 'vinograde.adult'

export const LEGAL_AGE = 18

export const isAdultConfirmed = () => localStorage.getItem(KEY) === 'yes'
export const confirmAdult = () => localStorage.setItem(KEY, 'yes')
