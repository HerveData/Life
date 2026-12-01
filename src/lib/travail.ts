import type { CategorieTache, NatureTache, Tache } from '../types/db'
import { dateCourte, depuisISO } from './dates'

export const CATEGORIES: { id: CategorieTache; libelle: string }[] = [
  { id: 'cours', libelle: 'Cours' },
  { id: 'alternance', libelle: 'Alternance' },
  { id: 'projet', libelle: 'Projet' },
]

export const NATURES: { id: NatureTache; libelle: string }[] = [
  { id: 'tache', libelle: 'Tâche' },
  { id: 'controle', libelle: 'Contrôle' },
  { id: 'rendu', libelle: 'Rendu' },
]

export const PRIORITES: { id: 1 | 2 | 3; libelle: string }[] = [
  { id: 1, libelle: 'Haute' },
  { id: 2, libelle: 'Normale' },
  { id: 3, libelle: 'Basse' },
]

export const libelleCategorie = (c: CategorieTache) => CATEGORIES.find((x) => x.id === c)?.libelle ?? c
export const libelleNature = (n: NatureTache) => NATURES.find((x) => x.id === n)?.libelle ?? n

/** Jours entre aujourd'hui et l'échéance (négatif = dépassée). */
export function joursRestants(echeance: string, auj: string): number {
  return Math.round((depuisISO(echeance).getTime() - depuisISO(auj).getTime()) / 86_400_000)
}

/** « Aujourd'hui », « Demain », « Dans 3 j », « En retard de 2 j » */
export function libelleEcheance(echeance: string, auj: string): string {
  const n = joursRestants(echeance, auj)
  if (n === 0) return 'Aujourd’hui'
  if (n === 1) return 'Demain'
  if (n > 1) return n <= 14 ? `Dans ${n} j` : dateCourte(echeance)
  return `En retard de ${-n} j`
}

/** « J-3 », « J-0 », « J+2 » */
export function compteARebours(echeance: string, auj: string): string {
  const n = joursRestants(echeance, auj)
  return n >= 0 ? `J-${n}` : `J+${-n}`
}

/** Urgente : pas faite et (en retard, ou dans les 2 jours, ou priorité haute avec échéance sous 7 jours). */
export function estUrgente(t: Tache, auj: string): boolean {
  if (t.faite) return false
  if (t.echeance === null) return t.priorite === 1
  const n = joursRestants(t.echeance, auj)
  return n <= 2 || (t.priorite === 1 && n <= 7)
}

/** Ordre d'affichage : en retard, puis priorité, puis échéance la plus proche, puis sans date. */
export function trierTaches(taches: Tache[], auj: string): Tache[] {
  return [...taches].sort((a, b) => {
    const retardA = a.echeance !== null && a.echeance < auj
    const retardB = b.echeance !== null && b.echeance < auj
    if (retardA !== retardB) return retardA ? -1 : 1
    if (a.priorite !== b.priorite) return a.priorite - b.priorite
    if (a.echeance !== b.echeance) {
      if (a.echeance === null) return 1
      if (b.echeance === null) return -1
      return a.echeance.localeCompare(b.echeance)
    }
    return a.cree_le.localeCompare(b.cree_le)
  })
}
