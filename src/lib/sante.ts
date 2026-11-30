/** Nom exact du raccourci iOS qui envoie les données Santé. */
export const NOM_RACCOURCI = 'Life Santé'

/** Ouvre l'app Raccourcis et lance le raccourci (bouton « Synchroniser »). */
export const LIEN_RACCOURCI = `shortcuts://run-shortcut?name=${encodeURIComponent(NOM_RACCOURCI)}`

/** 432 → « 7 h 12 » */
export function dureeSommeil(minutes: number): string {
  const h = Math.floor(minutes / 60)
  const m = Math.round(minutes % 60)
  return `${h} h ${String(m).padStart(2, '0')}`
}

/** '23:40:00' → '23:40' */
export function heureCourte(t: string | null): string {
  return t ? t.slice(0, 5) : '—'
}

/** Horodatage → « 1 déc. à 23:31 » */
export function momentImport(horodatage: string): string {
  const d = new Date(horodatage)
  const jour = d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })
  const heure = d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
  return `${jour} à ${heure}`
}
