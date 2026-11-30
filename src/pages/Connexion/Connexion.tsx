import { useState, type FormEvent } from 'react'
import { LogIn } from 'lucide-react'
import { supabase } from '../../lib/supabase'

/** Traduit les erreurs Supabase les plus courantes. */
function messageErreur(message: string): string {
  if (/invalid login credentials/i.test(message)) return 'E-mail ou mot de passe incorrect.'
  if (/email not confirmed/i.test(message)) return 'Adresse e-mail pas encore confirmée.'
  if (/fetch|network/i.test(message)) return 'Pas de connexion réseau.'
  return message
}

/**
 * Connexion par e-mail + mot de passe.
 * (Pas de lien magique : sur iPhone, le lien s'ouvrirait dans Safari
 * et non dans la PWA installée, qui a son propre stockage.)
 */
export function Connexion() {
  const [email, setEmail] = useState('')
  const [motDePasse, setMotDePasse] = useState('')
  const [erreur, setErreur] = useState<string | null>(null)
  const [enCours, setEnCours] = useState(false)

  const valider = async (e: FormEvent) => {
    e.preventDefault()
    setErreur(null)
    setEnCours(true)
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: motDePasse })
    // En cas de succès, AuthProvider reçoit la session et affiche l'app.
    if (error) setErreur(messageErreur(error.message))
    setEnCours(false)
  }

  return (
    <main className="connexion">
      <form className="connexion-boite" onSubmit={valider}>
        <img className="logo" src="/icon-180.png" alt="" />
        <h1>Life</h1>
        <input
          className="champ"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          placeholder="E-mail"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <input
          className="champ"
          type="password"
          autoComplete="current-password"
          placeholder="Mot de passe"
          value={motDePasse}
          onChange={(e) => setMotDePasse(e.target.value)}
          required
        />
        {erreur && (
          <p className="erreur" role="alert">
            {erreur}
          </p>
        )}
        <button className="bouton" type="submit" disabled={enCours}>
          <LogIn size={18} aria-hidden /> {enCours ? 'Connexion…' : 'Se connecter'}
        </button>
      </form>
    </main>
  )
}
