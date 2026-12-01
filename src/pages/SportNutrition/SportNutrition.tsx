import { lazy, Suspense } from 'react'
import { Activity, HeartPulse, TrendingUp } from 'lucide-react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { Card } from '../../components/Card'
import { NavigationJour } from '../../components/NavigationJour'
import { PageHeader } from '../../components/PageHeader'
import { useAujourdhui } from '../../hooks/useAujourdhui'
import { useSanteJour } from '../../hooks/useSante'
import { useObjectifsNutrition } from '../../hooks/useSport'
import { libelleJour } from '../../lib/dates'
import { formatNombre } from '../../lib/objectifs'
import { JournalMuscu } from './JournalMuscu'
import { Nutrition } from './Nutrition'

// Graphique (Recharts) chargé à la demande
const GraphiqueNutrition = lazy(() => import('./GraphiqueNutrition').then((m) => ({ default: m.GraphiqueNutrition })))

const ACCENT = 'var(--orange)'

export function SportNutrition() {
  const auj = useAujourdhui()
  const [params, setParams] = useSearchParams()
  const date = params.get('date') ?? auj
  const { sante, entrainements, chargement, erreur } = useSanteJour(date)
  const { cibles } = useObjectifsNutrition()

  if (date > auj || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return <Navigate to="/sport" replace />
  const allerA = (d: string) => setParams(d === auj ? {} : { date: d }, { replace: true })

  return (
    <>
      <PageHeader
        surTitre={libelleJour(date, auj)}
        titre="Sport & Nutrition"
        actions={
          <Link className="bouton-icone" to="/sport/progression" aria-label="Progression des exercices">
            <TrendingUp size={22} />
          </Link>
        }
      />

      <NavigationJour date={date} max={auj} onChange={allerA} />

      {erreur && (
        <Card>
          <p className="erreur" role="alert">
            {erreur}
          </p>
        </Card>
      )}

      <Card titre="Activité" icone={Activity} accent={ACCENT}>
        {chargement ? (
          <p className="carte-texte">Chargement…</p>
        ) : !sante ? (
          <p className="carte-texte">Pas encore de données Santé pour ce jour (import chaque soir à 23 h 30).</p>
        ) : (
          <div className="deux-chiffres">
            <div>
              <p className="chiffre">{sante.pas === null ? '—' : formatNombre(sante.pas)}</p>
              <p className="carte-texte">pas</p>
            </div>
            <div>
              <p className="chiffre">
                {sante.kcal_actives === null ? '—' : formatNombre(Math.round(sante.kcal_actives))}
                <small> kcal</small>
              </p>
              <p className="carte-texte">actives</p>
            </div>
          </div>
        )}
      </Card>

      <Card titre="Entraînements" icone={HeartPulse} accent={ACCENT}>
        {chargement ? (
          <p className="carte-texte">Chargement…</p>
        ) : entrainements.length === 0 ? (
          <p className="carte-texte">Aucun entraînement importé de Santé ce jour-là.</p>
        ) : (
          <ul className="liste-entrainements">
            {entrainements.map((e) => {
              const details = [
                e.duree_min !== null && `${Math.round(e.duree_min)} min`,
                e.kcal !== null && `${formatNombre(Math.round(e.kcal))} kcal`,
                e.fc_moy !== null && `${Math.round(e.fc_moy)} bpm`,
              ].filter(Boolean)
              return (
                <li key={e.id}>
                  <span className="ligne-nom">{e.type}</span>
                  <span className="ligne-detail">
                    {e.categorie === 'musculation' ? 'Salle' : e.categorie === 'cardio' ? 'Cardio' : 'Autre'}
                    {details.length > 0 && ` · ${details.join(' · ')}`}
                  </span>
                </li>
              )
            })}
          </ul>
        )}
      </Card>

      <JournalMuscu key={date} date={date} />

      <Nutrition sante={chargement ? null : sante} />

      <Suspense fallback={null}>
        <GraphiqueNutrition fin={date} cibleKcal={cibles?.kcal ?? null} cibleProteines={cibles?.proteines ?? null} />
      </Suspense>
    </>
  )
}
