import { createContext, useContext } from 'react'
import type { Session } from '@supabase/supabase-js'

export interface AuthContexte {
  /** null = pas connecté ; undefined = vérification en cours. */
  session: Session | null | undefined
  seDeconnecter: () => Promise<void>
}

export const AuthContext = createContext<AuthContexte | null>(null)

/** Accès à la session depuis n'importe quel composant. */
export function useAuth(): AuthContexte {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth doit être utilisé dans <AuthProvider>')
  return ctx
}
