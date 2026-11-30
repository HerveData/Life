import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { messageErreur } from '../lib/requetes'
import { debutObjectif, estAtteint, estPrevu, objectifsDuJour } from '../lib/objectifs'
import type { Journal, Objectif, SuiviObjectif } from '../types/db'
import { useFaits } from './useFaits'

type ChampsJournal = Partial<Pick<Journal, 'chose_notable' | 'humeur' | 'energie'>>

/**
 * Tout ce qu'il faut pour un jour : objectifs, suivi, journal, séries.
 * Les modifications sont « optimistes » : l'écran change tout de suite,
 * puis on enregistre dans Supabase (et on annule en cas d'erreur).
 */
export function useJournee(date: string) {
  const [objectifs, setObjectifs] = useState<Objectif[] | null>(null)
  const [suivis, setSuivis] = useState<Map<string, SuiviObjectif>>(new Map())
  const [journal, setJournal] = useState<Journal | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  /** Jour dont les données sont affichées (≠ date pendant un changement de jour). */
  const [dateChargee, setDateChargee] = useState<string | null>(null)
  const { faits, marquer } = useFaits()

  // Toujours la dernière version, pour les fonctions d'enregistrement
  const suivisRef = useRef(suivis)
  const journalRef = useRef(journal)
  useEffect(() => {
    suivisRef.current = suivis
    journalRef.current = journal
  }, [suivis, journal])

  const charger = useCallback(async () => {
    const [o, s, j] = await Promise.all([
      supabase.from('objectifs').select('*').order('ordre').order('cree_le'),
      supabase.from('suivi_objectifs').select('*').eq('date', date),
      supabase.from('journal').select('date, chose_notable, humeur, energie').eq('date', date).maybeSingle(),
    ])
    const e = o.error ?? s.error ?? j.error
    if (e) throw e
    return {
      objectifs: o.data as Objectif[],
      suivis: new Map((s.data as SuiviObjectif[]).map((l) => [l.objectif_id, l])),
      journal: j.data as Journal | null,
    }
  }, [date])

  useEffect(() => {
    let annule = false
    const appliquer = () =>
      charger()
        .then((r) => {
          if (annule) return
          setErreur(null)
          setObjectifs(r.objectifs)
          setSuivis(r.suivis)
          setJournal(r.journal)
          setDateChargee(date)
        })
        .catch((e) => !annule && setErreur(messageErreur(e)))
    appliquer()
    // Rechargement au retour au premier plan (ex. saisie faite sur l'iPad)
    const auRetour = () => document.visibilityState === 'visible' && appliquer()
    document.addEventListener('visibilitychange', auRetour)
    return () => {
      annule = true
      document.removeEventListener('visibilitychange', auRetour)
    }
  }, [charger, date])

  /** Enregistre la valeur d'un objectif pour ce jour. */
  const enregistrerValeur = useCallback(
    async (o: Objectif, valeur: number) => {
      const avant = suivisRef.current.get(o.id)
      const cible = avant?.cible_du_jour ?? o.cible
      const ligne: SuiviObjectif = {
        id: avant?.id ?? crypto.randomUUID(),
        objectif_id: o.id,
        date,
        valeur,
        cible_du_jour: cible,
        fait: estAtteint(o, valeur, cible),
        auto: false,
      }
      setSuivis((m) => new Map(m).set(o.id, ligne))
      marquer(o.id, date, ligne.fait)

      const { error } = await supabase
        .from('suivi_objectifs')
        .upsert(
          // auto: false → une saisie manuelle n'est plus marquée « Santé »
          { objectif_id: o.id, date, valeur, cible_du_jour: cible, fait: ligne.fait, auto: false },
          { onConflict: 'objectif_id,date' },
        )
      if (error) {
        setSuivis((m) => {
          const copie = new Map(m)
          if (avant) copie.set(o.id, avant)
          else copie.delete(o.id)
          return copie
        })
        marquer(o.id, date, avant?.fait ?? false)
        setErreur(messageErreur(error))
      }
    },
    [date, marquer],
  )

  /** Coche / décoche (une valeur cochée passe directement à la cible). */
  const basculer = useCallback(
    (o: Objectif) => {
      const s = suivisRef.current.get(o.id)
      if (s?.fait) return enregistrerValeur(o, 0)
      return enregistrerValeur(o, o.type === 'valeur' ? (s?.cible_du_jour ?? o.cible) : 1)
    },
    [enregistrerValeur],
  )

  /** Chose notable, humeur, énergie. */
  const enregistrerJournal = useCallback(
    async (champs: ChampsJournal) => {
      const avant = journalRef.current
      setJournal({ date, chose_notable: null, humeur: null, energie: null, ...avant, ...champs })
      const { error } = await supabase.from('journal').upsert({ date, ...champs }, { onConflict: 'user_id,date' })
      if (error) {
        setJournal(avant)
        setErreur(messageErreur(error))
      }
    },
    [date],
  )

  /** La chose notable est un objectif « texte » : coché dès qu'elle est écrite. */
  const enregistrerChoseNotable = useCallback(
    async (o: Objectif, texte: string) => {
      const propre = texte.trim()
      await enregistrerJournal({ chose_notable: propre || null })
      const deja = suivisRef.current.get(o.id)?.fait ?? false
      if (deja !== Boolean(propre)) await enregistrerValeur(o, propre ? 1 : 0)
    },
    [enregistrerJournal, enregistrerValeur],
  )

  const calcul = useMemo(() => {
    if (!objectifs) return null
    const duJour = objectifsDuJour(objectifs, suivis, date)
    const horsProgramme = objectifs.filter(
      (o) => o.actif && !duJour.includes(o) && debutObjectif(o) <= date && o.type !== 'texte',
    )
    const nbFaits = duJour.filter((o) => suivis.get(o.id)?.fait).length
    return { duJour, horsProgramme, nbFaits, total: duJour.length }
  }, [objectifs, suivis, date])

  return {
    chargement: dateChargee !== date && !erreur,
    erreur,
    effacerErreur: () => setErreur(null),
    objectifs: objectifs ?? [],
    suivis,
    journal,
    faits,
    duJour: calcul?.duJour ?? [],
    horsProgramme: calcul?.horsProgramme ?? [],
    nbFaits: calcul?.nbFaits ?? 0,
    total: calcul?.total ?? 0,
    estPrevu: (o: Objectif) => estPrevu(o, date),
    enregistrerValeur,
    basculer,
    enregistrerJournal,
    enregistrerChoseNotable,
  }
}
