import { ajouterJours, depuisISO, jourSemaine } from './dates'

export type Periode = '7j' | '30j' | '6m' | '1an'

export const PERIODES: { id: Periode; libelle: string; jours: number; parSemaine: boolean }[] = [
  { id: '7j', libelle: '7 j', jours: 7, parSemaine: false },
  { id: '30j', libelle: '30 j', jours: 30, parSemaine: false },
  { id: '6m', libelle: '6 mois', jours: 182, parSemaine: true },
  { id: '1an', libelle: '1 an', jours: 365, parSemaine: true },
]

export function infosPeriode(p: Periode) {
  return PERIODES.find((x) => x.id === p) ?? PERIODES[1]
}

/** Premier jour d'une période qui se termine aujourd'hui (aligné sur un lundi si regroupée par semaine). */
export function debutPeriode(p: Periode, fin: string): string {
  const { jours, parSemaine } = infosPeriode(p)
  const debut = ajouterJours(fin, 1 - jours)
  return parSemaine ? ajouterJours(debut, 1 - jourSemaine(debut)) : debut
}

export interface Seau<T> {
  /** Premier jour du seau (le jour, ou le lundi de la semaine). */
  debut: string
  /** Étiquette d'axe : « lun. », « 30/11 », « 23/11 ». */
  libelle: string
  /** Titre d'infobulle : « lundi 30 novembre », « semaine du 23 novembre ». */
  titre: string
  jours: T[]
}

/** Regroupe des valeurs journalières par jour ou par semaine. */
export function regrouper<T extends { date: string }>(p: Periode, valeurs: T[]): Seau<T>[] {
  const { parSemaine, jours } = infosPeriode(p)
  const seaux = new Map<string, Seau<T>>()
  for (const v of valeurs) {
    const cle = parSemaine ? ajouterJours(v.date, 1 - jourSemaine(v.date)) : v.date
    if (!seaux.has(cle)) {
      const d = depuisISO(cle)
      seaux.set(cle, {
        debut: cle,
        libelle:
          jours === 7
            ? d.toLocaleDateString('fr-FR', { weekday: 'short' })
            : d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' }),
        titre: parSemaine
          ? `Semaine du ${d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}`
          : d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }),
        jours: [],
      })
    }
    seaux.get(cle)!.jours.push(v)
  }
  return [...seaux.values()].sort((a, b) => a.debut.localeCompare(b.debut))
}

/** Moyenne des valeurs non vides (null s'il n'y en a aucune). */
export function moyenne(valeurs: (number | null | undefined)[]): number | null {
  const ok = valeurs.filter((v): v is number => typeof v === 'number' && Number.isFinite(v))
  return ok.length ? ok.reduce((s, v) => s + v, 0) / ok.length : null
}
