import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { messageErreur } from '../lib/requetes'
import { ajouterJours } from '../lib/dates'
import type { Entrainement, SanteJour } from '../types/db'

interface Etat<T> {
  donnees: T | undefined // undefined = chargement
  erreur: string | null
}

/** Exécute une requête quand `cle` change, en ignorant les réponses périmées. */
function useRequete<T>(cle: string, lire: () => Promise<T>): Etat<T> & { cle: string | null } {
  const [etat, setEtat] = useState<Etat<T> & { cle: string | null }>({ donnees: undefined, erreur: null, cle: null })

  useEffect(() => {
    let annule = false
    const appliquer = () =>
      lire()
        .then((donnees) => !annule && setEtat({ donnees, erreur: null, cle }))
        .catch((e) => !annule && setEtat({ donnees: undefined, erreur: messageErreur(e), cle }))
    appliquer()
    // Nouvel import possible pendant que l'app était en arrière-plan
    const auRetour = () => document.visibilityState === 'visible' && appliquer()
    document.addEventListener('visibilitychange', auRetour)
    return () => {
      annule = true
      document.removeEventListener('visibilitychange', auRetour)
    }
    // `lire` dépend uniquement de `cle`
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cle])

  // Données d'une ancienne clé = encore en chargement
  return etat.cle === cle ? etat : { donnees: undefined, erreur: null, cle: null }
}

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
