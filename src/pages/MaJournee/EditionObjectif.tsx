import { useState, type FormEvent } from 'react'
import { Archive } from 'lucide-react'
import { useNavigate, useParams } from 'react-router-dom'
import { Card } from '../../components/Card'
import { PageHeader } from '../../components/PageHeader'
import { useObjectifs, type ChampsObjectif } from '../../hooks/useObjectifs'
import { INITIALES_JOURS } from '../../lib/dates'
import { ICONES } from '../../lib/icones'
import type { Objectif, SourceSante } from '../../types/db'

const VIDE: ChampsObjectif = {
  nom: '',
  icone: 'circle-check',
  type: 'case',
  cible: 1,
  unite: null,
  jours: [1, 2, 3, 4, 5, 6, 7],
  source_sante: null,
}

/** Validations automatiques possibles selon le type d'objectif. */
const SOURCES: Record<'case' | 'valeur', [SourceSante | null, string][]> = {
  case: [
    [null, 'Aucune (saisie)'],
    ['musculation', 'Séance de musculation'],
    ['cardio', 'Séance de cardio'],
  ],
  valeur: [
    [null, 'Aucune (saisie)'],
    ['pas', 'Nombre de pas'],
  ],
}

/** Ajout (/journee/objectifs/nouveau) ou modification d'un objectif. */
export function EditionObjectif() {
  const { id } = useParams()
  const gestion = useObjectifs()
  const nouveau = id === 'nouveau'
  const objectif = gestion.objectifs?.find((o) => o.id === id)

  return (
    <>
      <PageHeader
        titre={nouveau ? 'Nouvel objectif' : 'Modifier'}
        retour={{ vers: '/journee/objectifs', libelle: 'Objectifs' }}
      />
      {!gestion.objectifs ? (
        <Card>
          <p className="carte-texte">{gestion.erreur ?? 'Chargement…'}</p>
        </Card>
      ) : !nouveau && !objectif ? (
        <Card>
          <p className="carte-texte">Objectif introuvable.</p>
        </Card>
      ) : (
        <Formulaire key={id} objectif={objectif} gestion={gestion} />
      )}
    </>
  )
}

function Formulaire({ objectif, gestion }: { objectif?: Objectif; gestion: ReturnType<typeof useObjectifs> }) {
  const navigate = useNavigate()
  const [champs, setChamps] = useState<ChampsObjectif>(() =>
    objectif
      ? {
          nom: objectif.nom,
          icone: objectif.icone,
          type: objectif.type,
          cible: objectif.cible,
          unite: objectif.unite,
          jours: objectif.jours,
          source_sante: objectif.source_sante,
        }
      : VIDE,
  )
  const [cibleTexte, setCibleTexte] = useState(String(champs.cible).replace('.', ','))
  const [enCours, setEnCours] = useState(false)
  const [confirmerRetrait, setConfirmerRetrait] = useState(false)
  const [erreurLocale, setErreurLocale] = useState<string | null>(null)

  const maj = (c: Partial<ChampsObjectif>) => setChamps((avant) => ({ ...avant, ...c }))

  const basculerJour = (j: number) =>
    maj({ jours: champs.jours.includes(j) ? champs.jours.filter((x) => x !== j) : [...champs.jours, j].sort() })

  const enregistrer = async (e: FormEvent) => {
    e.preventDefault()
    setErreurLocale(null)
    const nom = champs.nom.trim()
    const cible = champs.type === 'valeur' ? Number(cibleTexte.replace(/\s/g, '').replace(',', '.')) : 1
    if (!nom) return setErreurLocale('Donne un nom à l’objectif.')
    if (!Number.isFinite(cible) || cible <= 0) return setErreurLocale('La cible doit être un nombre positif.')
    if (champs.jours.length === 0) return setErreurLocale('Choisis au moins un jour.')

    const final: ChampsObjectif = {
      ...champs,
      nom,
      cible,
      unite: champs.type === 'valeur' ? champs.unite?.trim() || null : null,
    }
    setEnCours(true)
    const ok = objectif ? await gestion.modifier(objectif, final) : await gestion.ajouter(final)
    setEnCours(false)
    if (ok) navigate('/journee/objectifs')
  }

  const retirer = async () => {
    if (!objectif) return
    setEnCours(true)
    const ok = await gestion.retirer(objectif)
    setEnCours(false)
    if (ok) navigate('/journee/objectifs')
  }

  const erreur = erreurLocale ?? gestion.erreur

  return (
    <form className="formulaire" onSubmit={enregistrer}>
      <Card titre="Nom" accent="var(--vert)">
        <input
          className="champ champ-plein"
          value={champs.nom}
          onChange={(e) => maj({ nom: e.target.value })}
          placeholder="Ex. Méditation"
          maxLength={40}
          autoFocus={!objectif}
        />
      </Card>

      <Card titre="Icône" accent="var(--vert)">
        <div className="grille-icones" role="radiogroup" aria-label="Icône">
          {Object.entries(ICONES).map(([nom, Icone]) => (
            <button
              key={nom}
              type="button"
              role="radio"
              aria-checked={champs.icone === nom}
              aria-label={nom}
              className={`choix-icone${champs.icone === nom ? ' actif' : ''}`}
              onClick={() => maj({ icone: nom })}
            >
              <Icone size={22} />
            </button>
          ))}
        </div>
      </Card>

      <Card titre="Type" accent="var(--vert)">
        {champs.type === 'texte' ? (
          <p className="carte-texte">Texte libre, coché dès qu’il est rempli.</p>
        ) : (
          <>
            <div className="segments" role="radiogroup" aria-label="Type">
              {(
                [
                  ['case', 'Case à cocher'],
                  ['valeur', 'Valeur chiffrée'],
                ] as const
              ).map(([type, libelle]) => (
                <button
                  key={type}
                  type="button"
                  role="radio"
                  aria-checked={champs.type === type}
                  className={`segment${champs.type === type ? ' actif' : ''}`}
                  onClick={() => !objectif && maj({ type, source_sante: null })}
                  disabled={Boolean(objectif) && champs.type !== type}
                >
                  {libelle}
                </button>
              ))}
            </div>
            {objectif && <p className="aide">Le type ne change pas après la création, pour garder un historique cohérent.</p>}
            {champs.type === 'valeur' && (
              <div className="cible">
                <label>
                  <span className="aide">Cible</span>
                  <input
                    className="champ champ-plein"
                    inputMode="decimal"
                    value={cibleTexte}
                    onChange={(e) => setCibleTexte(e.target.value)}
                  />
                </label>
                <label>
                  <span className="aide">Unité</span>
                  <input
                    className="champ champ-plein"
                    value={champs.unite ?? ''}
                    onChange={(e) => maj({ unite: e.target.value })}
                    placeholder="pages, L, min…"
                    maxLength={12}
                  />
                </label>
              </div>
            )}
            {objectif && champs.type === 'valeur' && (
              <p className="aide">Une nouvelle cible s’applique à partir d’aujourd’hui ; les jours passés gardent l’ancienne.</p>
            )}
          </>
        )}
      </Card>

      {champs.type !== 'texte' && (
        <Card titre="Validation automatique" accent="var(--bleu)">
          <div className="choix-liste" role="radiogroup" aria-label="Validation automatique">
            {SOURCES[champs.type].map(([source, libelle]) => (
              <button
                key={source ?? 'aucune'}
                type="button"
                role="radio"
                aria-checked={champs.source_sante === source}
                className={`choix-ligne${champs.source_sante === source ? ' actif' : ''}`}
                onClick={() => maj({ source_sante: source })}
              >
                {libelle}
              </button>
            ))}
          </div>
          <p className="aide">
            {champs.source_sante === 'pas'
              ? 'La valeur est remplacée par les pas importés de Santé, et cochée si la cible est atteinte.'
              : champs.source_sante
                ? 'Cochée automatiquement si un entraînement de ce type est importé de Santé. Tu peux toujours cocher à la main.'
                : 'Cochée uniquement à la main.'}
          </p>
        </Card>
      )}

      <Card titre="Jours" accent="var(--vert)">
        <div className="jours" role="group" aria-label="Jours de la semaine">
          {INITIALES_JOURS.map((lettre, i) => {
            const j = i + 1
            const actif = champs.jours.includes(j)
            return (
              <button
                key={j}
                type="button"
                className={`jour${actif ? ' actif' : ''}`}
                aria-pressed={actif}
                aria-label={['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'][i]}
                onClick={() => basculerJour(j)}
              >
                {lettre}
              </button>
            )
          })}
        </div>
      </Card>

      {erreur && (
        <p className="erreur" role="alert">
          {erreur}
        </p>
      )}

      <button className="bouton" type="submit" disabled={enCours}>
        {objectif ? 'Enregistrer' : 'Ajouter'}
      </button>

      {objectif?.actif &&
        (confirmerRetrait ? (
          <Card>
            <p className="carte-texte" style={{ marginBottom: 12 }}>
              « {objectif.nom} » disparaîtra de la checklist. Son historique reste conservé et tu pourras le réactiver.
            </p>
            <div className="boutons-ligne">
              <button type="button" className="bouton bouton-neutre" onClick={() => setConfirmerRetrait(false)}>
                Annuler
              </button>
              <button type="button" className="bouton bouton-secondaire" onClick={retirer} disabled={enCours}>
                Retirer
              </button>
            </div>
          </Card>
        ) : (
          <button type="button" className="bouton bouton-secondaire" onClick={() => setConfirmerRetrait(true)}>
            <Archive size={18} aria-hidden /> Retirer l’objectif
          </button>
        ))}
    </form>
  )
}
