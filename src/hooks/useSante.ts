import { supabase } from '../lib/supabase'
import { ajouterJours } from '../lib/dates'
import type { Entrainement, SanteJour } from '../types/db'
import { useRequete } from './useRequete'

/** Données Santé et entraînements d'un jour. */
export function useSanteJour(date: string) {
  const { donnees, erreur } = useRequete(date, async () => {
    const [s, e] = await Promise.all([
      supabase.from('sante_jour').select('*').eq('date', date).maybeSingle(),
      supabase.from('entrainements').select('*').eq('date', date).order('type'),
    ])
    if (s.error) throw s.error
    if (e.error) throw e.error
    return { sante: s.data as SanteJour | null, entrainements: e.data as Entrainement[] }
  })
  return {
    chargement: donnees === undefined && !erreur,
    erreur,
    sante: donnees?.sante ?? null,
    entrainements: donnees?.entrainements ?? [],
  }
}

/** Dernière journée importée jusqu'à `date` incluse (résumé de l'Accueil). */
export function useDerniereSante(date: string) {
  const { donnees, erreur } = useRequete(`derniere-${date}`, async () => {
    const { data, error } = await supabase
      .from('sante_jour')
      .select('*')
      .lte('date', date)
      .order('date', { ascending: false })
      .limit(1)
      .maybeSingle()
    if (error) throw error
    return data as SanteJour | null
  })
  return { chargement: donnees === undefined && !erreur, erreur, sante: donnees ?? null }
}

/** Pesées des `nbJours` jours qui se terminent à `fin`. */
export function usePoids(fin: string, nbJours = 90) {
  const debut = ajouterJours(fin, 1 - nbJours)
  const { donnees } = useRequete(`poids-${debut}-${fin}`, async () => {
    const { data, error } = await supabase
      .from('sante_jour')
      .select('date, poids')
      .gte('date', debut)
      .lte('date', fin)
      .not('poids', 'is', null)
      .order('date')
    if (error) throw error
    return data as { date: string; poids: number }[]
  })
  return donnees ?? []
}
