import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { toutesLesLignes } from '../lib/requetes'

/** objectif_id → dates où l'objectif a été atteint */
export type Faits = Map<string, Set<string>>

/**
 * Charge toutes les dates « fait » de tous les objectifs (pour les séries
 * et les taux de réussite). `marquer` met à jour localement après une coche.
 */
export function useFaits() {
  const [faits, setFaits] = useState<Faits | null>(null)

  const recharger = useCallback(() => lireFaits().then(setFaits), [])

  useEffect(() => {
    let annule = false
    lireFaits()
      .then((carte) => !annule && setFaits(carte))
      .catch(() => !annule && setFaits(new Map()))
    return () => {
      annule = true
    }
  }, [])

  const marquer = useCallback((objectifId: string, date: string, fait: boolean) => {
    setFaits((avant) => {
      const carte = new Map(avant ?? [])
      const dates = new Set(carte.get(objectifId) ?? [])
      if (fait) dates.add(date)
      else dates.delete(date)
      carte.set(objectifId, dates)
      return carte
    })
  }, [])

  return { faits, marquer, recharger }
}

async function lireFaits(): Promise<Faits> {
  const lignes = await toutesLesLignes<{ objectif_id: string; date: string }>((de, a) =>
    supabase
      .from('suivi_objectifs')
      .select('objectif_id, date')
      .eq('fait', true)
      .order('date')
      .order('objectif_id')
      .range(de, a),
  )
  const carte: Faits = new Map()
  for (const { objectif_id, date } of lignes) {
    if (!carte.has(objectif_id)) carte.set(objectif_id, new Set())
    carte.get(objectif_id)!.add(date)
  }
  return carte
}
