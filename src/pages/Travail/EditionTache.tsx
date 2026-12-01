import { useState, type FormEvent } from 'react'
import { Trash2 } from 'lucide-react'
import { useNavigate, useParams } from 'react-router-dom'
import { Card } from '../../components/Card'
import { PageHeader } from '../../components/PageHeader'
import { useAujourdhui } from '../../hooks/useAujourdhui'
import { useTaches, type ChampsTache } from '../../hooks/useTaches'
import { CATEGORIES, NATURES, PRIORITES } from '../../lib/travail'
import type { Tache } from '../../types/db'

const ACCENT = 'var(--violet)'

/** Ajout (/travail/nouveau) ou modification (/travail/:id). */
export function EditionTache() {
  const { id } = useParams()
  const gestion = useTaches()
  const nouveau = id === 'nouveau'
  const tache = gestion.taches?.find((t) => t.id === id)

  return (
    <>
      <PageHeader titre={nouveau ? 'Nouveau' : 'Modifier'} retour={{ vers: '/travail', libelle: 'Travail' }} />
      {!gestion.taches ? (
        <Card>
          <p className="carte-texte">{gestion.erreur ?? 'Chargement…'}</p>
        </Card>
      ) : !nouveau && !tache ? (
        <Card>
          <p className="carte-texte">Élément introuvable (il a peut-être été supprimé, ou terminé il y a plus de 30 jours).</p>
        </Card>
      ) : (
        <Formulaire key={id} tache={tache} gestion={gestion} />
      )}
    </>
  )
}

function Segments<T extends string | number>({
  options,
  valeur,
  onChange,
  libelle,
}: {
  options: { id: T; libelle: string }[]
  valeur: T
  onChange: (v: T) => void
  libelle: string
}) {
  return (
    <div className="segments" style={{ gridTemplateColumns: `repeat(${options.length}, 1fr)` }} role="radiogroup" aria-label={libelle}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={valeur === o.id}
          className={`segment${valeur === o.id ? ' actif' : ''}`}
          onClick={() => onChange(o.id)}
        >
          {o.libelle}
        </button>
      ))}
    </div>
  )
}

function Formulaire({ tache, gestion }: { tache?: Tache; gestion: ReturnType<typeof useTaches> }) {
  const navigate = useNavigate()
  const auj = useAujourdhui()
  const [champs, setChamps] = useState<ChampsTache>(() =>
    tache
      ? {
          titre: tache.titre,
          nature: tache.nature,
          categorie: tache.categorie,
          priorite: tache.priorite,
          echeance: tache.echeance,
          notes: tache.notes,
        }
      : { titre: '', nature: 'tache', categorie: 'cours', priorite: 2, echeance: null, notes: null },
  )
  const [erreurLocale, setErreurLocale] = useState<string | null>(null)
  const [enCours, setEnCours] = useState(false)
  const [confirmer, setConfirmer] = useState(false)
  const maj = (c: Partial<ChampsTache>) => setChamps((a) => ({ ...a, ...c }))

  const enregistrer = async (e: FormEvent) => {
    e.preventDefault()
    setErreurLocale(null)
    const titre = champs.titre.trim()
    if (!titre) return setErreurLocale('Donne un titre.')
    if (champs.nature !== 'tache' && !champs.echeance) return setErreurLocale('Un contrôle ou un rendu a besoin d’une date.')
    setEnCours(true)
    const ok = await gestion.enregistrer({ ...champs, titre, notes: champs.notes?.trim() || null }, tache?.id)
    setEnCours(false)
    if (ok) navigate('/travail')
  }

  const supprimer = async () => {
    if (!tache) return
    setEnCours(true)
    const ok = await gestion.supprimer(tache.id)
    setEnCours(false)
    if (ok) navigate('/travail')
  }

  const erreur = erreurLocale ?? gestion.erreur

  return (
    <form className="formulaire" onSubmit={enregistrer}>
      <Card titre="Titre" accent={ACCENT}>
        <input
          className="champ champ-plein"
          value={champs.titre}
          onChange={(e) => maj({ titre: e.target.value })}
          placeholder="Ex. Partiel de bases de données"
          maxLength={120}
          autoFocus={!tache}
        />
      </Card>

      <Card titre="Type" accent={ACCENT}>
        <Segments libelle="Type" options={NATURES} valeur={champs.nature} onChange={(nature) => maj({ nature })} />
      </Card>

      <Card titre="Catégorie" accent={ACCENT}>
        <Segments libelle="Catégorie" options={CATEGORIES} valeur={champs.categorie} onChange={(categorie) => maj({ categorie })} />
      </Card>

      <Card titre="Priorité" accent={ACCENT}>
        <Segments libelle="Priorité" options={PRIORITES} valeur={champs.priorite} onChange={(priorite) => maj({ priorite })} />
      </Card>

      <Card titre={champs.nature === 'tache' ? 'Date limite' : 'Date'} accent={ACCENT}>
        <div className="ligne-date">
          <input
            className="champ champ-plein"
            type="date"
            value={champs.echeance ?? ''}
            min={tache ? undefined : auj}
            onChange={(e) => maj({ echeance: e.target.value || null })}
            aria-label="Date"
          />
          {champs.nature === 'tache' && champs.echeance && (
            <button type="button" className="bouton-texte" onClick={() => maj({ echeance: null })}>
              Aucune
            </button>
          )}
        </div>
      </Card>

      <Card titre="Notes" accent={ACCENT}>
        <textarea
          className="champ champ-plein champ-notes"
          rows={3}
          value={champs.notes ?? ''}
          onChange={(e) => maj({ notes: e.target.value })}
          placeholder="Salle, chapitres à réviser, lien…"
        />
      </Card>

      {erreur && (
        <p className="erreur" role="alert">
          {erreur}
        </p>
      )}

      <button className="bouton bouton-violet" type="submit" disabled={enCours}>
        {tache ? 'Enregistrer' : 'Ajouter'}
      </button>

      {tache &&
        (confirmer ? (
          <Card>
            <p className="carte-texte" style={{ marginBottom: 12 }}>
              Supprimer définitivement « {tache.titre} » ?
            </p>
            <div className="boutons-ligne">
              <button type="button" className="bouton bouton-neutre" onClick={() => setConfirmer(false)}>
                Annuler
              </button>
              <button type="button" className="bouton bouton-secondaire" onClick={supprimer} disabled={enCours}>
                Supprimer
              </button>
            </div>
          </Card>
        ) : (
          <button type="button" className="bouton bouton-secondaire" onClick={() => setConfirmer(true)}>
            <Trash2 size={18} aria-hidden /> Supprimer
          </button>
        ))}
    </form>
  )
}
