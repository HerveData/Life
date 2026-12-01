import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { messageErreur } from '../lib/requetes'
import type { Tache } from '../types/db'
import { estTableManquante } from './useRequete'

export type ChampsTache = Pick<Tache, 'titre' | 'nature' | 'categorie' | 'priorite' | 'echeance' | 'notes'>

const COLONNES = 'id, titre, nature, categorie, priorite, echeance, faite, faite_le, notes, cree_le'

/** Tâches à faire + tâches terminées depuis 30 jours. */
async function lireTaches(): Promise<Tache[]> {
  const depuis = new Date(Date.now() - 30 * 86_400_000).toISOString()
  const { data, error } = await supabase
    .from('taches')
    .select(COLONNES)
    .or(`faite.eq.false,faite_le.gte."${depuis}"`)
    .order('echeance', { ascending: true, nullsFirst: false })
  if (error) throw error
  return data as Tache[]
}

export function useTaches() {
  const [taches, setTaches] = useState<Tache[] | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  const [tableManquante, setTableManquante] = useState(false)

  const traiterErreur = useCallback((e: unknown) => {
    setTableManquante(estTableManquante(e))
    setErreur(messageErreur(e))
  }, [])

  const charger = useCallback(() => lireTaches().then(setTaches).catch(traiterErreur), [traiterErreur])

  useEffect(() => {
    let annule = false
    const appliquer = () =>
      lireTaches()
        .then((t) => !annule && (setTaches(t), setErreur(null)))
        .catch((e) => !annule && traiterErreur(e))
    appliquer()
    const auRetour = () => document.visibilityState === 'visible' && appliquer()
    document.addEventListener('visibilitychange', auRetour)
    return () => {
      annule = true
      document.removeEventListener('visibilitychange', auRetour)
    }
  }, [traiterErreur])

  /** Coche / décoche (optimiste). */
  const basculer = async (t: Tache) => {
    const faite = !t.faite
    const faite_le = faite ? new Date().toISOString() : null
    setTaches((liste) => liste?.map((x) => (x.id === t.id ? { ...x, faite, faite_le } : x)) ?? null)
    const { error } = await supabase.from('taches').update({ faite, faite_le }).eq('id', t.id)
    if (error) {
      setTaches((liste) => liste?.map((x) => (x.id === t.id ? t : x)) ?? null)
      setErreur(messageErreur(error))
    }
  }

  const enregistrer = async (champs: ChampsTache, id?: string) => {
    setErreur(null)
    const { error } = id
      ? await supabase.from('taches').update(champs).eq('id', id)
      : await supabase.from('taches').insert(champs)
    if (error) {
      traiterErreur(error)
      return false
    }
    await charger()
    return true
  }

  const supprimer = async (id: string) => {
    setErreur(null)
    const { error } = await supabase.from('taches').delete().eq('id', id)
    if (error) {
      traiterErreur(error)
      return false
    }
    await charger()
    return true
  }

  return { taches, erreur, tableManquante, basculer, enregistrer, supprimer }
}
