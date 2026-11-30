import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, SlidersHorizontal } from 'lucide-react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { Card } from '../../components/Card'
import { PageHeader } from '../../components/PageHeader'
import { ProgressRing } from '../../components/ProgressRing'
import { useAujourdhui } from '../../hooks/useAujourdhui'
import { useJournee } from '../../hooks/useJournee'
import { ajouterJours, dateLongue, libelleJour } from '../../lib/dates'
import { serieActuelle } from '../../lib/objectifs'
import type { Objectif } from '../../types/db'
import { LigneObjectif } from './LigneObjectif'
import { NoteSur5 } from './NoteSur5'

const HUMEURS = ['😣', '🙁', '😐', '🙂', '😄']
const ENERGIES = ['1', '2', '3', '4', '5']

export function MaJournee() {
  const auj = useAujourdhui()
  const [params, setParams] = useSearchParams()
  const date = params.get('date') ?? auj
  const j = useJournee(date)

  // Pas de saisie dans le futur
  if (date > auj || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return <Navigate to="/journee" replace />

  const allerA = (d: string) => setParams(d === auj ? {} : { date: d }, { replace: true })

  const serie = (o: Objectif) => (j.faits ? serieActuelle(o, j.faits.get(o.id) ?? new Set(), auj) : 0)

  const ligne = (o: Objectif) => (
    <LigneObjectif
      key={`${o.id}-${date}`}
      objectif={o}
      suivi={j.suivis.get(o.id)}
      serie={date === auj ? serie(o) : 0}
      choseNotable={j.journal?.chose_notable}
      onBasculer={() => j.basculer(o)}
      onValeur={(v) => j.enregistrerValeur(o, v)}
      onChoseNotable={(t) => j.enregistrerChoseNotable(o, t)}
    />
  )

  return (
    <>
      <PageHeader
        surTitre={libelleJour(date, auj)}
        titre="Ma journée"
        actions={
          <>
            <Link className="bouton-icone" to="/journee/historique" aria-label="Historique">
              <CalendarDays size={22} />
            </Link>
            <Link className="bouton-icone" to="/journee/objectifs" aria-label="Gérer les objectifs">
              <SlidersHorizontal size={22} />
            </Link>
          </>
        }
      />

      <nav className="navigation-jour" aria-label="Changer de jour">
        <button type="button" className="bouton-icone" onClick={() => allerA(ajouterJours(date, -1))} aria-label="Jour précédent">
          <ChevronLeft size={24} />
        </button>
        <span className="navigation-jour-date">{dateLongue(date)}</span>
        <button
          type="button"
          className="bouton-icone"
          onClick={() => allerA(ajouterJours(date, 1))}
          disabled={date >= auj}
          aria-label="Jour suivant"
        >
          <ChevronRight size={24} />
        </button>
      </nav>

      {j.erreur && (
        <Card>
          <p className="erreur" role="alert">
            {j.erreur}
          </p>
        </Card>
      )}

      {j.chargement ? (
        <Card>
          <p className="carte-texte">Chargement…</p>
        </Card>
      ) : (
        <>
          <Card accent="var(--vert)">
            <div className="progression-jour">
              <ProgressRing valeur={j.total ? j.nbFaits / j.total : 0} taille={88}>
                <span className="progression-chiffre">
                  {j.nbFaits}/{j.total}
                </span>
              </ProgressRing>
              <div>
                <p className="progression-titre">
                  {j.total === 0
                    ? 'Aucun objectif prévu'
                    : j.nbFaits === j.total
                      ? 'Journée réussie !'
                      : `${j.total - j.nbFaits} objectif${j.total - j.nbFaits > 1 ? 's' : ''} restant${j.total - j.nbFaits > 1 ? 's' : ''}`}
                </p>
                <p className="carte-texte">{Math.round(j.total ? (100 * j.nbFaits) / j.total : 0)} % atteints</p>
              </div>
            </div>
          </Card>

          {j.duJour.length > 0 ? (
            <Card titre="Objectifs du jour" accent="var(--vert)">
              <ul className="liste-objectifs">{j.duJour.map(ligne)}</ul>
            </Card>
          ) : (
            <Card>
              <p className="carte-texte">
                Aucun objectif ce jour-là. <Link to="/journee/objectifs">Gérer les objectifs</Link>
              </p>
            </Card>
          )}

          {j.horsProgramme.length > 0 && (
            <details className="carte hors-programme">
              <summary>
                Hors programme ({j.horsProgramme.length})
                <ChevronDown size={18} aria-hidden className="hors-programme-chevron" />
              </summary>
              <ul className="liste-objectifs">{j.horsProgramme.map(ligne)}</ul>
            </details>
          )}

          <Card titre="Humeur et énergie" accent="var(--vert)">
            <NoteSur5
              libelle="Humeur"
              valeur={j.journal?.humeur ?? null}
              symboles={HUMEURS}
              onChoisir={(v) => j.enregistrerJournal({ humeur: v })}
            />
            <NoteSur5
              libelle="Énergie"
              valeur={j.journal?.energie ?? null}
              symboles={ENERGIES}
              onChoisir={(v) => j.enregistrerJournal({ energie: v })}
            />
          </Card>
        </>
      )}
    </>
  )
}
