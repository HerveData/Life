import { useEffect, useRef, useState } from 'react'
import { messageErreur } from '../lib/requetes'

interface Etat<T> {
  donnees: T | undefined // undefined = chargement
  erreur: string | null
  /** Vrai si la table n'existe pas encore (migration pas exécutée). */
  tableManquante: boolean
}

/** Erreur Supabase « table inconnue » : la migration n'a pas encore été lancée. */
export function estTableManquante(e: unknown): boolean {
  const err = e as { code?: string; message?: string } | null
  return (
    err?.code === 'PGRST205' ||
    err?.code === '42P01' ||
    /schema cache|does not exist/i.test(err?.message ?? '')
  )
}

/**
 * Exécute `lire` quand `cle` change, ignore les réponses périmées
 * et recharge quand l'app revient au premier plan.
 */
export function useRequete<T>(cle: string, lire: () => Promise<T>) {
  const [etat, setEtat] = useState<Etat<T> & { cle: string | null }>({
    donnees: undefined,
    erreur: null,
    tableManquante: false,
    cle: null,
  })
  const [version, setVersion] = useState(0)
  const lireRef = useRef(lire)
  useEffect(() => {
    lireRef.current = lire
  })

  useEffect(() => {
    let annule = false
    const appliquer = () =>
      lireRef
        .current()
        .then((donnees) => !annule && setEtat({ donnees, erreur: null, tableManquante: false, cle }))
        .catch(
          (e) =>
            !annule &&
            setEtat({ donnees: undefined, erreur: messageErreur(e), tableManquante: estTableManquante(e), cle }),
        )
    appliquer()
    const auRetour = () => document.visibilityState === 'visible' && appliquer()
    document.addEventListener('visibilitychange', auRetour)
    return () => {
      annule = true
      document.removeEventListener('visibilitychange', auRetour)
    }
  }, [cle, version])

  const actuel = etat.cle === cle ? etat : { donnees: undefined, erreur: null, tableManquante: false }
  return {
    ...actuel,
    chargement: actuel.donnees === undefined && !actuel.erreur,
    /** Relit les données (après une écriture). */
    recharger: () => setVersion((v) => v + 1),
  }
}
