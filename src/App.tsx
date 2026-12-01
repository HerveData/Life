import { lazy, Suspense, type ReactNode } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { useAuth } from './hooks/useAuth'
import { supabaseConfigure } from './lib/supabase'
import { Accueil } from './pages/Accueil/Accueil'
import { Connexion } from './pages/Connexion/Connexion'
import { EditionObjectif } from './pages/MaJournee/EditionObjectif'
import { GestionObjectifs } from './pages/MaJournee/GestionObjectifs'
import { Historique } from './pages/MaJournee/Historique'
import { MaJournee } from './pages/MaJournee/MaJournee'
import { Sante } from './pages/Sante/Sante'
import { SportNutrition } from './pages/SportNutrition/SportNutrition'
import { EditionTache } from './pages/Travail/EditionTache'
import { Travail } from './pages/Travail/Travail'

// Pages avec graphiques (Recharts, ~100 kB) : chargées seulement à l'ouverture.
const Statistiques = lazy(() => import('./pages/Statistiques/Statistiques').then((m) => ({ default: m.Statistiques })))
const Progression = lazy(() => import('./pages/SportNutrition/Progression').then((m) => ({ default: m.Progression })))

function Differe({ children }: { children: ReactNode }) {
  return <Suspense fallback={<p className="carte carte-texte">Chargement…</p>}>{children}</Suspense>
}

export function App() {
  const { session } = useAuth()

  if (!supabaseConfigure) return <ConfigManquante />

  // Session en cours de lecture : écran de chargement (évite un flash de l'écran de connexion)
  if (session === undefined) {
    return (
      <div className="chargement">
        <img src="/icon-180.png" alt="Chargement" />
      </div>
    )
  }

  if (!session) return <Connexion />

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Accueil />} />
        <Route path="journee" element={<MaJournee />} />
        <Route path="journee/historique" element={<Historique />} />
        <Route path="journee/objectifs" element={<GestionObjectifs />} />
        <Route path="journee/objectifs/:id" element={<EditionObjectif />} />
        <Route path="sport" element={<SportNutrition />} />
        <Route
          path="sport/progression"
          element={
            <Differe>
              <Progression />
            </Differe>
          }
        />
        <Route path="sante" element={<Sante />} />
        <Route path="travail" element={<Travail />} />
        <Route path="travail/:id" element={<EditionTache />} />
        <Route
          path="stats"
          element={
            <Differe>
              <Statistiques />
            </Differe>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}

function ConfigManquante() {
  return (
    <main className="connexion">
      <div className="connexion-boite carte">
        <h2 className="carte-titre" style={{ color: 'var(--rouge)' }}>
          Configuration Supabase manquante
        </h2>
        <p className="carte-texte">
          Renseigne <code>VITE_SUPABASE_URL</code> et <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> dans{' '}
          <code>.env.local</code> (en local) ou dans les variables d’environnement Vercel, puis relance.
        </p>
      </div>
    </main>
  )
}
