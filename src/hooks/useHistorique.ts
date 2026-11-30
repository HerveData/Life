import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import { messageErreur, toutesLesLignes } from '../lib/requetes'
import { ajouterJours } from '../lib/dates'
import { debutObjectif, objectifsDuJour } from '../lib/objectifs'
import type { Journal, Objectif, SuiviObjectif } from '../types/db'

export interface JourHistorique {
  date: string
  /** Taux de réussite 0…1, ou null si aucune donnée (avant le début du suivi). */
  taux: number | null
  objectifs: Objectif[]
  suivis: Map<string, SuiviObjectif>
  journal: Journal | null
}

/** Historique jour par jour entre `debut` et `fin` (inclus). */
export function useHistorique(debut: string, fin: string) {
  const [donnees, setDonnees] = useState<{
    objectifs: Objectif[]
    suivis: SuiviObjectif[]
    journaux: Journal[]
  } | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)

  useEffect(() => {
    let annule = false
    Promise.all([
      supabase.from('objectifs').select('*').order('ordre'),
      toutesLesLignes<SuiviObjectif>((de, a) =>
        supabase
          .from('suivi_objectifs')
          .select('*')
          .gte('date', debut)
          .lte('date', fin)
          .order('date')
          .order('objectif_id')
          .range(de, a),
      ),
      toutesLesLignes<Journal>((de, a) =>
        supabase
          .from('journal')
          .select('date, chose_notable, humeur, energie')
          .gte('date', debut)
          .lte('date', fin)
          .order('date')
          .range(de, a),
      ),
    ])
      .then(([o, suivis, journaux]) => {
        if (o.error) throw o.error
        if (!annule) setDonnees({ objectifs: o.data as Objectif[], suivis, journaux })
      })
      .catch((e) => !annule && setErreur(messageErreur(e)))
    return () => {
      annule = true
    }
  }, [debut, fin])

  const jours = useMemo(() => {
    const carte = new Map<string, JourHistorique>()
    if (!donnees) return carte
    const { objectifs, suivis, journaux } = donnees
    const premierJour = objectifs.reduce((min, o) => (debutObjectif(o) < min ? debutObjectif(o) : min), fin)

    const suivisParJour = new Map<string, Map<string, SuiviObjectif>>()
    for (const s of suivis) {
      if (!suivisParJour.has(s.date)) suivisParJour.set(s.date, new Map())
      suivisParJour.get(s.date)!.set(s.objectif_id, s)
    }
    const journalParJour = new Map(journaux.map((j) => [j.date, j]))

    for (let d = debut; d <= fin; d = ajouterJours(d, 1)) {
      const s = suivisParJour.get(d) ?? new Map<string, SuiviObjectif>()
      const liste = objectifsDuJour(objectifs, s, d)
      const nbFaits = liste.filter((o) => s.get(o.id)?.fait).length
      const taux = d < premierJour || liste.length === 0 ? null : nbFaits / liste.length
      carte.set(d, { date: d, taux, objectifs: liste, suivis: s, journal: journalParJour.get(d) ?? null })
    }
    return carte
  }, [donnees, debut, fin])

  return { jours, chargement: !donnees && !erreur, erreur }
}
