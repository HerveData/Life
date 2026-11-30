import { createClient } from '@supabase/supabase-js'

// Les variables VITE_* sont lues dans .env.local en local, et dans les
// variables d'environnement du projet Vercel en production.
const url = import.meta.env.VITE_SUPABASE_URL
const cle = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

/** Faux si .env.local (ou Vercel) n'est pas encore rempli. */
export const supabaseConfigure = Boolean(url && cle)

/**
 * Client Supabase unique pour toute l'app.
 * La session est gardée dans le localStorage de la PWA : on reste connecté
 * entre deux ouvertures, et le jeton est rafraîchi automatiquement.
 */
export const supabase = createClient(url ?? 'http://localhost', cle ?? 'non-configuree', {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
  },
})
