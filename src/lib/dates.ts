/**
 * Les jours sont manipulés en texte 'YYYY-MM-DD' (comme la colonne `date`
 * de PostgreSQL), toujours en heure locale : pas de décalage UTC à minuit.
 */

const pad = (n: number) => String(n).padStart(2, '0')

export function versISO(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function depuisISO(iso: string): Date {
  const [a, m, j] = iso.split('-').map(Number)
  return new Date(a, m - 1, j)
}

export function aujourdhui(): string {
  return versISO(new Date())
}

export function ajouterJours(iso: string, n: number): string {
  const d = depuisISO(iso)
  d.setDate(d.getDate() + n)
  return versISO(d)
}

/** 1 = lundi … 7 = dimanche */
export function jourSemaine(iso: string): number {
  const j = depuisISO(iso).getDay()
  return j === 0 ? 7 : j
}

/** Date locale d'un timestamptz (ex. cree_le). */
export function dateLocaleDe(horodatage: string): string {
  return versISO(new Date(horodatage))
}

/** « lundi 30 novembre » */
export function dateLongue(date: Date | string = new Date()): string {
  const d = typeof date === 'string' ? depuisISO(date) : date
  return d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
}

/** « 30 nov. 2026 » */
export function dateCourte(iso: string): string {
  return depuisISO(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })
}

/** « Aujourd'hui », « Hier » ou « samedi 28 novembre » */
export function libelleJour(iso: string, reference = aujourdhui()): string {
  if (iso === reference) return 'Aujourd’hui'
  if (iso === ajouterJours(reference, -1)) return 'Hier'
  return dateLongue(iso)
}

/** Salutation selon l'heure. */
export function salutation(date: Date = new Date()): string {
  const h = date.getHours()
  return h >= 5 && h < 18 ? 'Bonjour' : 'Bonsoir'
}

export const INITIALES_JOURS = ['L', 'M', 'M', 'J', 'V', 'S', 'D']

/** « tous les jours », « en semaine », « lun., mer., ven. » */
export function libelleJours(jours: number[]): string {
  const tries = [...jours].sort()
  if (tries.length === 7) return 'tous les jours'
  if (tries.join() === '1,2,3,4,5') return 'en semaine'
  if (tries.join() === '6,7') return 'le week-end'
  const noms = ['lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.', 'dim.']
  return tries.map((j) => noms[j - 1]).join(', ')
}
