/** « lundi 30 novembre » */
export function dateLongue(date: Date = new Date()): string {
  return date.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
}

/** Salutation selon l'heure. */
export function salutation(date: Date = new Date()): string {
  const h = date.getHours()
  if (h >= 5 && h < 18) return 'Bonjour'
  return 'Bonsoir'
}
