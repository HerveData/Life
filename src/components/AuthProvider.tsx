import { useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import { AuthContext } from '../hooks/useAuth'

/**
 * Écoute la session Supabase et la partage à toute l'app.
 * onAuthStateChange se déclenche à la connexion, à la déconnexion
 * et à chaque rafraîchissement du jeton.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_evenement, nouvelle) => {
      setSession(nouvelle)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const seDeconnecter = async () => {
    await supabase.auth.signOut()
  }

  return <AuthContext.Provider value={{ session, seDeconnecter }}>{children}</AuthContext.Provider>
}
