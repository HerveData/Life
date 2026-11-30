import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { messageErreur } from '../lib/requetes'
import { aujourdhui } from '../lib/dates'
import { estAtteint } from '../lib/objectifs'
import type { Objectif } from '../types/db'

export type ChampsObjectif = Pick<Objectif, 'nom' | 'icone' | 'type' | 'cible' | 'unite' | 'jours' | 'source_sante'>

async function lireObjectifs(): Promise<Objectif[]> {
  const { data, error } = await supabase.from('objectifs').select('*').order('ordre').order('cree_le')
  if (error) throw error
  return data as Objectif[]
}

/** Liste des objectifs (actifs et retirés) et leur gestion. Jamais de suppression. */
export function useObjectifs() {
  const [objectifs, setObjectifs] = useState<Objectif[] | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)

  const charger = useCallback(
    () =>
      lireObjectifs()
        .then(setObjectifs)
        .catch((e) => setErreur(messageErreur(e))),
    [],
  )

  useEffect(() => {
    let annule = false
    lireObjectifs()
      .then((liste) => !annule && setObjectifs(liste))
      .catch((e) => !annule && setErreur(messageErreur(e)))
    return () => {
      annule = true
    }
  }, [])

  const executer = async (action: () => PromiseLike<{ error: unknown }>) => {
    setErreur(null)
    const { error } = await action()
    if (error) {
      setErreur(messageErreur(error))
      return false
    }
    await charger()
    return true
  }

  const ajouter = (champs: ChampsObjectif) => {
    const ordre = Math.max(0, ...(objectifs ?? []).map((o) => o.ordre)) + 1
    return executer(() => supabase.from('objectifs').insert({ ...champs, ordre }))
  }

  /**
   * Modifie un objectif. Si la cible change, la ligne d'aujourd'hui prend
   * la nouvelle cible ; les jours passés gardent leur cible_du_jour.
   */
  const modifier = (o: Objectif, champs: Partial<ChampsObjectif>) =>
    executer(async () => {
      const res = await supabase.from('objectifs').update(champs).eq('id', o.id)
      if (res.error || champs.cible === undefined || champs.cible === o.cible) return res
      const cible = champs.cible
      const jour = aujourdhui()
      const { data } = await supabase
        .from('suivi_objectifs')
        .select('valeur')
        .eq('objectif_id', o.id)
        .eq('date', jour)
        .maybeSingle()
      if (!data) return res
      return supabase
        .from('suivi_objectifs')
        .update({ cible_du_jour: cible, fait: estAtteint(o, Number(data.valeur), cible) })
        .eq('objectif_id', o.id)
        .eq('date', jour)
    })

  const retirer = (o: Objectif) =>
    executer(() =>
      supabase.from('objectifs').update({ actif: false, retire_le: new Date().toISOString() }).eq('id', o.id),
    )

  const reactiver = (o: Objectif) =>
    executer(() => {
      const ordre = Math.max(0, ...(objectifs ?? []).map((x) => x.ordre)) + 1
      return supabase.from('objectifs').update({ actif: true, retire_le: null, ordre }).eq('id', o.id)
    })

  /** Échange la position avec le voisin du dessus (-1) ou du dessous (+1). */
  const deplacer = (o: Objectif, sens: -1 | 1) => {
    const actifs = (objectifs ?? []).filter((x) => x.actif)
    const i = actifs.findIndex((x) => x.id === o.id)
    const voisin = actifs[i + sens]
    if (!voisin) return Promise.resolve(false)
    // Ordres distincts garantis : position dans la liste
    const ordreA = i + 1
    const ordreB = i + sens + 1
    setObjectifs((liste) =>
      liste
        ? [...liste]
            .map((x) => (x.id === o.id ? { ...x, ordre: ordreB } : x.id === voisin.id ? { ...x, ordre: ordreA } : x))
            .sort((a, b) => a.ordre - b.ordre)
        : liste,
    )
    return executer(async () => {
      const mises = await Promise.all(
        actifs.map((x, k) => {
          const ordre = x.id === o.id ? ordreB : x.id === voisin.id ? ordreA : k + 1
          return x.ordre === ordre ? null : supabase.from('objectifs').update({ ordre }).eq('id', x.id)
        }),
      )
      return { error: mises.find((m) => m?.error)?.error ?? null }
    })
  }

  return {
    objectifs,
    erreur,
    actifs: (objectifs ?? []).filter((o) => o.actif),
    retires: (objectifs ?? []).filter((o) => !o.actif),
    ajouter,
    modifier,
    retirer,
    reactiver,
    deplacer,
  }
}
