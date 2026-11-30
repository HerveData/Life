import { useEffect, useState } from 'react'
import { aujourdhui } from '../lib/dates'

/**
 * Date du jour qui se met à jour quand l'app revient au premier plan :
 * une PWA peut rester ouverte en arrière-plan d'un jour à l'autre.
 */
export function useAujourdhui(): string {
  const [jour, setJour] = useState(aujourdhui)

  useEffect(() => {
    const verifier = () => setJour(aujourdhui())
    document.addEventListener('visibilitychange', verifier)
    window.addEventListener('focus', verifier)
    const minute = window.setInterval(verifier, 60_000)
    return () => {
      document.removeEventListener('visibilitychange', verifier)
      window.removeEventListener('focus', verifier)
      window.clearInterval(minute)
    }
  }, [])

  return jour
}
