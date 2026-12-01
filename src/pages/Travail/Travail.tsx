import { useState, type CSSProperties } from 'react'
import { CalendarClock, ChevronDown, ChevronRight, Flag, ListTodo, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Card } from '../../components/Card'
import { Checkbox } from '../../components/Checkbox'
import { PageHeader } from '../../components/PageHeader'
import { useAujourdhui } from '../../hooks/useAujourdhui'
import { useTaches } from '../../hooks/useTaches'
import { dateLongue } from '../../lib/dates'
import {
  CATEGORIES,
  compteARebours,
  joursRestants,
  libelleCategorie,
  libelleEcheance,
  libelleNature,
  trierTaches,
} from '../../lib/travail'
import type { CategorieTache, Tache } from '../../types/db'

const ACCENT = 'var(--violet)'

export function Travail() {
  const auj = useAujourdhui()
  const { taches, erreur, tableManquante, basculer } = useTaches()
  const [filtre, setFiltre] = useState<CategorieTache | null>(null)

  const visibles = (taches ?? []).filter((t) => !filtre || t.categorie === filtre)
  const aVenir = visibles
    .filter((t) => t.nature !== 'tache' && !t.faite)
    .sort((a, b) => a.echeance!.localeCompare(b.echeance!))
  const aFaire = trierTaches(
    visibles.filter((t) => t.nature === 'tache' && !t.faite),
    auj,
  )
  const terminees = visibles
    .filter((t) => t.faite)
    .sort((a, b) => (b.faite_le ?? '').localeCompare(a.faite_le ?? ''))

  return (
    <>
      <PageHeader
        titre="Travail"
        actions={
          !tableManquante && (
            <Link className="bouton-icone" to="/travail/nouveau" aria-label="Ajouter une tâche, un contrôle ou un rendu">
              <Plus size={22} />
            </Link>
          )
        }
      />

      {tableManquante ? (
        <Card titre="Base pas encore à jour" accent={ACCENT}>
          <p className="carte-texte">La table des tâches n’existe pas encore : exécute la migration du lot 6 (voir A_FAIRE.md).</p>
        </Card>
      ) : (
        <>
          {erreur && (
            <Card>
              <p className="erreur" role="alert">
                {erreur}
              </p>
            </Card>
          )}

          <div className="puces-defilantes puces-violet" role="radiogroup" aria-label="Catégorie">
            {[{ id: null, libelle: 'Tout' }, ...CATEGORIES].map((c) => (
              <button
                key={c.id ?? 'tout'}
                type="button"
                role="radio"
                aria-checked={filtre === c.id}
                className={`puce${filtre === c.id ? ' actif' : ''}`}
                onClick={() => setFiltre(c.id)}
              >
                {c.libelle}
              </button>
            ))}
          </div>

          {!taches ? (
            <Card>
              <p className="carte-texte">Chargement…</p>
            </Card>
          ) : (
            <>
              <Card titre="Contrôles et rendus à venir" icone={CalendarClock} accent={ACCENT}>
                {aVenir.length === 0 ? (
                  <p className="carte-texte">Rien de prévu. Ajoute un contrôle ou un rendu avec le bouton +.</p>
                ) : (
                  <ul className="liste-taches">
                    {aVenir.map((t) => (
                      <LigneTache key={t.id} tache={t} auj={auj} onBasculer={() => basculer(t)} rebours />
                    ))}
                  </ul>
                )}
              </Card>

              <Card titre="Tâches" icone={ListTodo} accent={ACCENT}>
                {aFaire.length === 0 ? (
                  <p className="carte-texte">Aucune tâche en cours.</p>
                ) : (
                  <ul className="liste-taches">
                    {aFaire.map((t) => (
                      <LigneTache key={t.id} tache={t} auj={auj} onBasculer={() => basculer(t)} />
                    ))}
                  </ul>
                )}
              </Card>

              {terminees.length > 0 && (
                <details className="carte hors-programme">
                  <summary>
                    Terminées depuis 30 jours ({terminees.length})
                    <ChevronDown size={18} aria-hidden className="hors-programme-chevron" />
                  </summary>
                  <ul className="liste-taches">
                    {terminees.map((t) => (
                      <LigneTache key={t.id} tache={t} auj={auj} onBasculer={() => basculer(t)} />
                    ))}
                  </ul>
                </details>
              )}
            </>
          )}
        </>
      )}
    </>
  )
}

function LigneTache({
  tache: t,
  auj,
  onBasculer,
  rebours = false,
}: {
  tache: Tache
  auj: string
  onBasculer: () => void
  rebours?: boolean
}) {
  const n = t.echeance ? joursRestants(t.echeance, auj) : null
  const etat = n === null || t.faite ? '' : n < 0 ? ' en-retard' : n <= 2 ? ' proche' : ''
  const details = [
    t.nature !== 'tache' && libelleNature(t.nature),
    libelleCategorie(t.categorie),
    t.echeance && (rebours ? dateLongue(t.echeance) : libelleEcheance(t.echeance, auj)),
  ].filter(Boolean)

  return (
    <li className={`ligne-tache${t.faite ? ' faite' : ''}`}>
      <Checkbox fait={t.faite} accent="var(--violet)" libelle={t.titre} onBasculer={onBasculer} />
      <Link className="ligne-tache-corps" to={`/travail/${t.id}`}>
        <span className="ligne-nom">
          {t.priorite === 1 && !t.faite && <Flag size={14} aria-label="Priorité haute" className="drapeau" />}
          {t.titre}
        </span>
        <span className={`ligne-detail${rebours ? '' : etat}`}>{details.join(' · ')}</span>
      </Link>
      {rebours && t.echeance && (
        <span
          className={`rebours${etat}`}
          style={{ '--accent': 'var(--violet)' } as CSSProperties}
          aria-label={libelleEcheance(t.echeance, auj)}
        >
          {compteARebours(t.echeance, auj)}
        </span>
      )}
      {!rebours && <ChevronRight size={18} aria-hidden className="gestion-chevron" />}
    </li>
  )
}
