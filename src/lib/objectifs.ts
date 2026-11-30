import type { Objectif, SuiviObjectif } from '../types/db'
import { ajouterJours, dateLocaleDe, jourSemaine } from './dates'

/** Premier jour de suivi de l'objectif. */
export function debutObjectif(o: Objectif): string {
  return dateLocaleDe(o.cree_le)
}

/**
 * L'objectif était-il au programme ce jour-là ?
 * Bon jour de la semaine, après sa création et avant son éventuel retrait.
 */
export function estPrevu(o: Objectif, date: string): boolean {
  if (!o.jours.includes(jourSemaine(date))) return false
  if (date < debutObjectif(o)) return false
  if (o.retire_le && date >= dateLocaleDe(o.retire_le)) return false
  return true
}

/**
 * Objectifs qui comptent pour un jour donné : ceux qui étaient prévus,
 * plus ceux faits en bonus (hors programme).
 */
export function objectifsDuJour(
  objectifs: Objectif[],
  suivis: Map<string, SuiviObjectif>,
  date: string,
): Objectif[] {
  return objectifs.filter((o) => suivis.get(o.id)?.fait || estPrevu(o, date))
}

/** Un objectif est-il atteint avec cette valeur ? */
export function estAtteint(o: Objectif, valeur: number, cible: number): boolean {
  return o.type === 'valeur' ? valeur >= cible : valeur >= 1
}

/** Pas des boutons − / + : environ un dixième de la cible, arrondi (5, 1000, 0,25…). */
export function pasIncrement(cible: number): number {
  const brut = cible / 10
  const puissance = 10 ** Math.floor(Math.log10(brut))
  const m = brut / puissance
  const n = m < 1.5 ? 1 : m < 3.5 ? 2.5 : m < 7.5 ? 5 : 10
  return arrondir(n * puissance)
}

export function arrondir(n: number): number {
  return Math.round(n * 1000) / 1000
}

export function formatNombre(n: number): string {
  return n.toLocaleString('fr-FR', { maximumFractionDigits: 2 })
}

// ---------------------------------------------------------------------
// Séries et taux de réussite
// `faits` = ensemble des dates où l'objectif a été atteint.
// Un jour non prévu (ex. dimanche de repos) ne casse pas une série ;
// aujourd'hui non encore fait non plus (la journée n'est pas finie).
// ---------------------------------------------------------------------

export function serieActuelle(o: Objectif, faits: Set<string>, auj: string): number {
  const debut = debutObjectif(o)
  let n = 0
  for (let d = auj; d >= debut; d = ajouterJours(d, -1)) {
    if (faits.has(d)) n++
    else if (estPrevu(o, d) && d !== auj) break
  }
  return n
}

export function meilleureSerie(o: Objectif, faits: Set<string>, auj: string): number {
  let debut = debutObjectif(o)
  for (const d of faits) if (d < debut) debut = d
  let courante = 0
  let meilleure = 0
  for (let d = debut; d <= auj; d = ajouterJours(d, 1)) {
    if (faits.has(d)) meilleure = Math.max(meilleure, ++courante)
    else if (estPrevu(o, d) && d !== auj) courante = 0
  }
  return meilleure
}

/** Part des jours prévus réussis sur les `nbJours` derniers jours (null si aucun jour). */
export function tauxReussite(o: Objectif, faits: Set<string>, auj: string, nbJours = 30): number | null {
  let prevus = 0
  let reussis = 0
  for (let i = 0; i < nbJours; i++) {
    const d = ajouterJours(auj, -i)
    if (!estPrevu(o, d)) continue
    if (d === auj && !faits.has(d)) continue // journée en cours
    prevus++
    if (faits.has(d)) reussis++
  }
  return prevus === 0 ? null : reussis / prevus
}
