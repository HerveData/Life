import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { messageErreur, toutesLesLignes } from '../lib/requetes'
import { ajouterJours } from '../lib/dates'
import type { MuscuSerie, ObjectifsNutrition, SanteJour } from '../types/db'
import { estTableManquante, useRequete } from './useRequete'

/** Exercices proposés tant qu'il n'y a pas d'historique. */
export const EXERCICES_COURANTS = [
  'Développé couché',
  'Squat',
  'Soulevé de terre',
  'Développé militaire',
  'Rowing barre',
  'Tractions',
  'Dips',
  'Curl biceps',
  'Extension triceps',
  'Presse à cuisses',
]

/** Séries de musculation d'un jour, avec ajout et suppression. */
export function useMuscuJour(date: string) {
  const req = useRequete(`muscu-${date}`, async () => {
    const { data, error } = await supabase
      .from('muscu_series')
      .select('id, date, exercice, serie, reps, charge_kg')
      .eq('date', date)
      .order('cree_le')
    if (error) throw error
    return data as MuscuSerie[]
  })
  const [erreurEcriture, setErreurEcriture] = useState<string | null>(null)

  const ajouter = async (exercice: string, reps: number, charge_kg: number) => {
    setErreurEcriture(null)
    const nom = exercice.trim()
    const serie = Math.max(0, ...(req.donnees ?? []).filter((s) => s.exercice === nom).map((s) => s.serie)) + 1
    const { error } = await supabase.from('muscu_series').insert({ date, exercice: nom, serie, reps, charge_kg })
    if (error) setErreurEcriture(messageErreur(error))
    else req.recharger()
    return !error
  }

  const supprimer = async (id: string) => {
    setErreurEcriture(null)
    const { error } = await supabase.from('muscu_series').delete().eq('id', id)
    if (error) setErreurEcriture(messageErreur(error))
    else req.recharger()
  }

  return {
    series: req.donnees ?? [],
    chargement: req.chargement,
    erreur: erreurEcriture ?? req.erreur,
    tableManquante: req.tableManquante,
    ajouter,
    supprimer,
  }
}

/** Tous les exercices déjà saisis, du plus récent au plus ancien. */
export function useExercices() {
  const req = useRequete('exercices', async () => {
    const lignes = await toutesLesLignes<{ exercice: string }>((de, a) =>
      supabase.from('muscu_series').select('exercice').order('date', { ascending: false }).range(de, a),
    )
    return [...new Set(lignes.map((l) => l.exercice))]
  })
  return { exercices: req.donnees ?? [], chargement: req.chargement, tableManquante: req.tableManquante }
}

export interface SeanceExercice {
  date: string
  chargeMax: number
  /** Somme des répétitions × charge. */
  volume: number
  series: number
}

/** Une séance par date pour un exercice : charge max et volume. */
export function resumerSeances(series: Pick<MuscuSerie, 'date' | 'reps' | 'charge_kg'>[]): SeanceExercice[] {
  const parDate = new Map<string, SeanceExercice>()
  for (const s of series) {
    const seance = parDate.get(s.date) ?? { date: s.date, chargeMax: 0, volume: 0, series: 0 }
    seance.chargeMax = Math.max(seance.chargeMax, Number(s.charge_kg))
    seance.volume += s.reps * Number(s.charge_kg)
    seance.series++
    parDate.set(s.date, seance)
  }
  return [...parDate.values()].sort((a, b) => a.date.localeCompare(b.date))
}

/** Historique complet d'un exercice. */
export function useProgression(exercice: string | null) {
  const req = useRequete(`progression-${exercice ?? ''}`, async () => {
    if (!exercice) return []
    const lignes = await toutesLesLignes<Pick<MuscuSerie, 'date' | 'reps' | 'charge_kg'>>((de, a) =>
      supabase
        .from('muscu_series')
        .select('date, reps, charge_kg')
        .eq('exercice', exercice)
        .order('date')
        .order('serie')
        .range(de, a),
    )
    return resumerSeances(lignes)
  })
  return { seances: req.donnees ?? [], chargement: req.chargement, erreur: req.erreur }
}

/** Cibles nutritionnelles (une ligne par compte). */
export function useObjectifsNutrition() {
  const req = useRequete('objectifs-nutrition', async () => {
    const { data, error } = await supabase
      .from('objectifs_nutrition')
      .select('kcal, proteines, glucides, lipides')
      .maybeSingle()
    if (error) throw error
    return (data as ObjectifsNutrition | null) ?? { kcal: null, proteines: null, glucides: null, lipides: null }
  })
  const [erreurEcriture, setErreurEcriture] = useState<string | null>(null)

  const enregistrer = async (cibles: ObjectifsNutrition) => {
    setErreurEcriture(null)
    const { error } = await supabase.from('objectifs_nutrition').upsert(cibles, { onConflict: 'user_id' })
    if (error) {
      setErreurEcriture(estTableManquante(error) ? 'Migration du lot 5 pas encore exécutée.' : messageErreur(error))
      return false
    }
    req.recharger()
    return true
  }

  return {
    cibles: req.donnees ?? null,
    tableManquante: req.tableManquante,
    erreur: erreurEcriture,
    enregistrer,
  }
}

export type NutritionJour = Pick<SanteJour, 'date' | 'kcal_conso' | 'proteines' | 'glucides' | 'lipides'>

/** Nutrition des `nbJours` jours qui se terminent à `fin`. */
export function useNutritionPeriode(fin: string, nbJours = 7) {
  const debut = ajouterJours(fin, 1 - nbJours)
  const req = useRequete(`nutrition-${debut}-${fin}`, async () => {
    const { data, error } = await supabase
      .from('sante_jour')
      .select('date, kcal_conso, proteines, glucides, lipides')
      .gte('date', debut)
      .lte('date', fin)
      .order('date')
    if (error) throw error
    return data as NutritionJour[]
  })
  return { debut, jours: req.donnees ?? [], chargement: req.chargement }
}
