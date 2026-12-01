import { useState, type FormEvent } from 'react'
import { Dumbbell, Plus, Repeat, Trash2 } from 'lucide-react'
import { Card } from '../../components/Card'
import { EXERCICES_COURANTS, useExercices, useMuscuJour } from '../../hooks/useSport'
import { formatNombre } from '../../lib/objectifs'
import type { MuscuSerie } from '../../types/db'

const nombre = (t: string) => Number(t.replace(/\s/g, '').replace(',', '.'))

/** Journal de musculation d'un jour : séries groupées par exercice + saisie rapide. */
export function JournalMuscu({ date }: { date: string }) {
  const { series, chargement, erreur, tableManquante, ajouter, supprimer } = useMuscuJour(date)
  const { exercices } = useExercices()
  const [exercice, setExercice] = useState('')
  const [reps, setReps] = useState('10')
  const [charge, setCharge] = useState('')
  const [enCours, setEnCours] = useState(false)
  const [erreurSaisie, setErreurSaisie] = useState<string | null>(null)

  if (tableManquante) {
    return (
      <Card titre="Musculation" icone={Dumbbell} accent="var(--orange)">
        <p className="carte-texte">
          La table du journal n’existe pas encore : exécute la migration du lot 5 (voir A_FAIRE.md).
        </p>
      </Card>
    )
  }

  // Séries groupées par exercice, dans l'ordre de saisie
  const groupes = new Map<string, MuscuSerie[]>()
  for (const s of series) groupes.set(s.exercice, [...(groupes.get(s.exercice) ?? []), s])

  const valider = async (e: FormEvent) => {
    e.preventDefault()
    setErreurSaisie(null)
    const r = nombre(reps)
    const c = charge.trim() ? nombre(charge) : 0
    if (!exercice.trim()) return setErreurSaisie('Indique l’exercice.')
    if (!Number.isInteger(r) || r < 1) return setErreurSaisie('Nombre de répétitions invalide.')
    if (!Number.isFinite(c) || c < 0) return setErreurSaisie('Charge invalide.')
    setEnCours(true)
    await ajouter(exercice, r, c)
    setEnCours(false)
  }

  const repeter = async (s: MuscuSerie) => {
    setEnCours(true)
    await ajouter(s.exercice, s.reps, Number(s.charge_kg))
    setEnCours(false)
  }

  const suggestions = [...new Set([...exercices, ...EXERCICES_COURANTS])]

  return (
    <Card titre="Musculation" icone={Dumbbell} accent="var(--orange)">
      {chargement ? (
        <p className="carte-texte">Chargement…</p>
      ) : groupes.size === 0 ? (
        <p className="carte-texte">Aucune série ce jour-là.</p>
      ) : (
        <ul className="muscu-liste">
          {[...groupes.entries()].map(([nom, liste]) => {
            const volume = liste.reduce((v, s) => v + s.reps * Number(s.charge_kg), 0)
            return (
              <li key={nom} className="muscu-exercice">
                <div className="muscu-entete">
                  <span className="ligne-nom">{nom}</span>
                  <span className="ligne-detail">
                    {liste.length} série{liste.length > 1 ? 's' : ''} · {formatNombre(volume)} kg
                  </span>
                </div>
                <ol className="muscu-series">
                  {liste.map((s, i) => (
                    <li key={s.id}>
                      <span className="muscu-numero">{i + 1}</span>
                      <span className="muscu-valeur">
                        {s.reps} × {formatNombre(Number(s.charge_kg))} kg
                      </span>
                      <button
                        type="button"
                        className="bouton-icone petit"
                        onClick={() => supprimer(s.id)}
                        aria-label={`Supprimer la série ${i + 1} de ${nom}`}
                      >
                        <Trash2 size={17} />
                      </button>
                    </li>
                  ))}
                </ol>
                <button
                  type="button"
                  className="bouton-texte"
                  disabled={enCours}
                  onClick={() => repeter(liste[liste.length - 1])}
                >
                  <Repeat size={16} aria-hidden /> Série identique
                </button>
              </li>
            )
          })}
        </ul>
      )}

      <form className="muscu-formulaire" onSubmit={valider}>
        <input
          className="champ champ-plein"
          list="exercices-connus"
          placeholder="Exercice (ex. Squat)"
          value={exercice}
          onChange={(e) => setExercice(e.target.value)}
          autoCapitalize="sentences"
          aria-label="Exercice"
        />
        <datalist id="exercices-connus">
          {suggestions.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
        <div className="muscu-chiffres">
          <label>
            <span className="aide">Répétitions</span>
            <input className="champ champ-plein" inputMode="numeric" value={reps} onChange={(e) => setReps(e.target.value)} />
          </label>
          <label>
            <span className="aide">Charge (kg)</span>
            <input
              className="champ champ-plein"
              inputMode="decimal"
              placeholder="0"
              value={charge}
              onChange={(e) => setCharge(e.target.value)}
            />
          </label>
        </div>
        {(erreurSaisie ?? erreur) && (
          <p className="erreur" role="alert">
            {erreurSaisie ?? erreur}
          </p>
        )}
        <button className="bouton" type="submit" disabled={enCours}>
          <Plus size={18} aria-hidden /> Ajouter la série
        </button>
      </form>
    </Card>
  )
}
