import { useMemo } from 'react'
import { supabase } from '../lib/supabase'
import { toutesLesLignes } from '../lib/requetes'
import { ajouterJours } from '../lib/dates'
import { jourExemple } from '../lib/exemple'
import { debutPeriode, type Periode } from '../lib/periodes'
import type { SanteJour } from '../types/db'
import { useHistorique } from './useHistorique'
import { useRequete } from './useRequete'

export interface JourStat {
  date: string
  taux: number | null
  pas: number | null
  sommeil_min: number | null
  kcal_actives: number | null
  kcal_conso: number | null
  poids: number | null
  humeur: number | null
  energie: number | null
  /** Au moins un entraînement ce jour-là. */
  sport: boolean
}

/** Quelles familles de données viennent de l'exemple faute de vraies données. */
export interface SourcesExemple {
  taux: boolean
  sante: boolean
  journal: boolean
}

/**
 * Données jour par jour d'une période, pour les graphiques.
 * Chaque famille (objectifs, Santé, journal) bascule sur l'exemple
 * si elle n'a aucune vraie donnée sur la période.
 */
export function useStatistiques(periode: Periode, fin: string) {
  const debut = debutPeriode(periode, fin)
  const historique = useHistorique(debut, fin)

  const sante = useRequete(`stats-${debut}-${fin}`, async () => {
    const [jours, seances, objectifPas] = await Promise.all([
      toutesLesLignes<Pick<SanteJour, 'date' | 'pas' | 'sommeil_min' | 'kcal_actives' | 'kcal_conso' | 'poids'>>(
        (de, a) =>
          supabase
            .from('sante_jour')
            .select('date, pas, sommeil_min, kcal_actives, kcal_conso, poids')
            .gte('date', debut)
            .lte('date', fin)
            .order('date')
            .range(de, a),
      ),
      toutesLesLignes<{ date: string }>((de, a) =>
        supabase.from('entrainements').select('date').gte('date', debut).lte('date', fin).order('date').range(de, a),
      ),
      supabase.from('objectifs').select('cible').eq('source_sante', 'pas').eq('actif', true).limit(1).maybeSingle(),
    ])
    return {
      jours: new Map(jours.map((j) => [j.date, j])),
      sport: new Set(seances.map((s) => s.date)),
      ciblePas: (objectifPas.data?.cible as number | undefined) ?? null,
    }
  })

  const resultat = useMemo(() => {
    if (!sante.donnees || historique.chargement) return null
    const { jours: santeParJour, sport, ciblePas } = sante.donnees
    const dates: string[] = []
    for (let d = debut; d <= fin; d = ajouterJours(d, 1)) dates.push(d)

    const exemple: SourcesExemple = {
      taux: ![...historique.jours.values()].some((j) => j.taux !== null),
      sante: santeParJour.size === 0,
      journal: ![...historique.jours.values()].some((j) => j.journal?.humeur || j.journal?.energie),
    }

    const jours: JourStat[] = dates.map((date) => {
      const ex = exemple.taux || exemple.sante || exemple.journal ? jourExemple(date) : null
      const h = historique.jours.get(date)
      const s = santeParJour.get(date)
      return {
        date,
        taux: exemple.taux ? ex!.taux : (h?.taux ?? null),
        pas: exemple.sante ? ex!.pas : (s?.pas ?? null),
        sommeil_min: exemple.sante ? ex!.sommeil_min : (s?.sommeil_min ?? null),
        kcal_actives: exemple.sante ? ex!.kcal_actives : (s?.kcal_actives ?? null),
        kcal_conso: exemple.sante ? ex!.kcal_conso : (s?.kcal_conso ?? null),
        poids: exemple.sante ? ex!.poids : (s?.poids ?? null),
        sport: exemple.sante ? ex!.sport : sport.has(date),
        humeur: exemple.journal ? ex!.humeur : (h?.journal?.humeur ?? null),
        energie: exemple.journal ? ex!.energie : (h?.journal?.energie ?? null),
      }
    })
    return { jours, exemple, ciblePas: exemple.sante ? 10000 : ciblePas }
  }, [sante.donnees, historique.chargement, historique.jours, debut, fin])

  return {
    chargement: !resultat && !sante.erreur && !historique.erreur,
    erreur: sante.erreur ?? historique.erreur,
    jours: resultat?.jours ?? [],
    exemple: resultat?.exemple ?? { taux: false, sante: false, journal: false },
    ciblePas: resultat?.ciblePas ?? null,
  }
}
