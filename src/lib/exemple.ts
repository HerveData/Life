/**
 * Données d'exemple, utilisées seulement quand une période n'a aucune vraie
 * donnée (l'écran l'indique toujours par une pastille « Exemple »).
 * Générées de façon déterministe : une date donne toujours les mêmes valeurs.
 */
import { ajouterJours, depuisISO, jourSemaine } from './dates'

/** Générateur pseudo-aléatoire 0…1 à partir d'une graine (mulberry32). */
function aleatoire(graine: number): () => number {
  let a = graine >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function graineDe(texte: string): number {
  let h = 2166136261
  for (let i = 0; i < texte.length; i++) h = Math.imul(h ^ texte.charCodeAt(i), 16777619)
  return h
}

export interface JourExemple {
  date: string
  pas: number
  sommeil_min: number
  kcal_actives: number
  kcal_conso: number
  proteines: number
  glucides: number
  lipides: number
  poids: number
  humeur: number
  energie: number
  taux: number
  sport: boolean
  typeSport: string | null
}

const borne = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

export function jourExemple(date: string): JourExemple {
  const r = aleatoire(graineDe(date))
  const weekend = jourSemaine(date) >= 6
  const sport = r() < (weekend ? 0.35 : 0.55)
  const muscu = sport && r() < 0.55
  const sommeil = Math.round(borne(420 + (r() - 0.5) * 110 + (weekend ? 35 : 0), 300, 560))
  const pas = Math.round(borne(8200 + (r() - 0.45) * 7000 + (sport && !muscu ? 3500 : 0), 1500, 22000))
  // Tendance lente du poids (−0,8 kg sur 6 mois) + bruit
  const jours = (depuisISO(date).getTime() - depuisISO('2026-01-01').getTime()) / 86_400_000
  const poids = Math.round((75.2 - jours * 0.0045 + (r() - 0.5) * 0.6) * 10) / 10
  const humeur = Math.round(borne(3 + (sommeil - 420) / 60 + (r() - 0.5) * 2, 1, 5))
  const energie = Math.round(borne(3 + (sport ? 0.8 : -0.2) + (sommeil - 420) / 90 + (r() - 0.5) * 2, 1, 5))
  const conso = Math.round(borne(2250 + (r() - 0.5) * 700, 1500, 3200))
  return {
    date,
    pas,
    sommeil_min: sommeil,
    kcal_actives: Math.round(borne(300 + pas / 40 + (sport ? 250 : 0) + (r() - 0.5) * 120, 80, 1400)),
    kcal_conso: conso,
    proteines: Math.round(conso * (0.24 + (r() - 0.5) * 0.08) / 4),
    glucides: Math.round(conso * (0.47 + (r() - 0.5) * 0.08) / 4),
    lipides: Math.round(conso * (0.29 + (r() - 0.5) * 0.06) / 9),
    poids,
    humeur,
    energie,
    taux: Math.round(borne(0.45 + r() * 0.55 + (sport ? 0.1 : 0), 0, 1) * 7) / 7,
    sport,
    typeSport: sport ? (muscu ? 'Musculation' : r() < 0.6 ? 'Course à pied' : 'Vélo') : null,
  }
}

export function joursExemple(debut: string, fin: string): JourExemple[] {
  const res: JourExemple[] = []
  for (let d = debut; d <= fin; d = ajouterJours(d, 1)) res.push(jourExemple(d))
  return res
}

/** Séances de musculation d'exemple pour un exercice (progression). */
export function seancesMuscuExemple(exercice: string, fin: string, nbSemaines = 12) {
  const r = aleatoire(graineDe(exercice))
  const base = 40 + Math.round(r() * 40)
  const seances: { date: string; series: { reps: number; charge_kg: number }[] }[] = []
  for (let s = nbSemaines - 1; s >= 0; s--) {
    for (const decalage of [0, 3]) {
      const date = ajouterJours(fin, -(s * 7 + decalage))
      const charge = Math.round((base + (nbSemaines - s) * 1.25 + (r() - 0.5) * 3) / 2.5) * 2.5
      seances.push({
        date,
        series: [0, 1, 2].map((i) => ({ reps: Math.max(5, 10 - i - Math.round(r() * 2)), charge_kg: charge })),
      })
    }
  }
  return seances.sort((a, b) => a.date.localeCompare(b.date))
}
