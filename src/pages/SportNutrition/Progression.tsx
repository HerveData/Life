import { TrendingUp, Weight } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { Card } from '../../components/Card'
import { Graphique, type PointGraphique } from '../../components/Graphique'
import { PageHeader } from '../../components/PageHeader'
import { useAujourdhui } from '../../hooks/useAujourdhui'
import { resumerSeances, useExercices, useProgression, type SeanceExercice } from '../../hooks/useSport'
import { dateCourte, depuisISO } from '../../lib/dates'
import { seancesMuscuExemple } from '../../lib/exemple'
import { formatNombre } from '../../lib/objectifs'

const EXEMPLE = 'Développé couché'

/** Progression d'un exercice : charge max et volume par séance. */
export function Progression() {
  const auj = useAujourdhui()
  const [params, setParams] = useSearchParams()
  const { exercices, chargement: chargementListe, tableManquante } = useExercices()
  const modeExemple = !chargementListe && exercices.length === 0
  const choisi = params.get('exercice') ?? exercices[0] ?? null
  const reel = useProgression(modeExemple ? null : choisi)

  const seances: SeanceExercice[] = modeExemple
    ? resumerSeances(seancesMuscuExemple(EXEMPLE, auj).flatMap((s) => s.series.map((x) => ({ date: s.date, ...x }))))
    : reel.seances

  const points: PointGraphique[] = seances.map((s) => {
    const d = depuisISO(s.date)
    return {
      libelle: d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' }),
      titre: `${d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })} (${s.series} séries)`,
      charge: s.chargeMax,
      volume: s.volume,
    }
  })
  const record = seances.reduce<SeanceExercice | null>((m, s) => (!m || s.chargeMax > m.chargeMax ? s : m), null)
  const ecart = seances.length >= 2 ? seances.at(-1)!.chargeMax - seances[0].chargeMax : null
  const nom = modeExemple ? EXEMPLE : choisi

  return (
    <>
      <PageHeader titre="Progression" retour={{ vers: '/sport', libelle: 'Sport' }} />

      {tableManquante ? (
        <Card>
          <p className="carte-texte">Journal de musculation indisponible : exécute la migration du lot 5 (voir A_FAIRE.md).</p>
        </Card>
      ) : (
        <>
          {exercices.length > 0 && (
            <div className="puces-defilantes" role="radiogroup" aria-label="Exercice">
              {exercices.map((e) => (
                <button
                  key={e}
                  type="button"
                  role="radio"
                  aria-checked={e === choisi}
                  className={`puce${e === choisi ? ' actif' : ''}`}
                  onClick={() => setParams({ exercice: e }, { replace: true })}
                >
                  {e}
                </button>
              ))}
            </div>
          )}

          {modeExemple && (
            <Card>
              <p className="carte-texte">
                Aucune série saisie pour l’instant : voici un exemple avec « {EXEMPLE} ». Ajoute tes séries dans l’onglet
                Sport, elles apparaîtront ici.
              </p>
            </Card>
          )}

          {(chargementListe || reel.chargement) && !modeExemple ? (
            <Card>
              <p className="carte-texte">Chargement…</p>
            </Card>
          ) : seances.length === 0 ? (
            <Card>
              <p className="carte-texte">Pas encore de séance pour cet exercice.</p>
            </Card>
          ) : (
            <>
              <Card titre={`${nom} · charge max`} icone={Weight} accent="var(--orange)">
                {modeExemple && <span className="pastille pastille-exemple">Exemple</span>}
                <p className="chiffre">
                  {record ? formatNombre(record.chargeMax) : '—'}
                  <small> kg</small>
                </p>
                <p className="carte-texte">
                  Record le {record ? dateCourte(record.date) : '—'}
                  {ecart !== null &&
                    ` · ${ecart >= 0 ? '+' : '−'}${formatNombre(Math.abs(ecart))} kg depuis la première séance`}
                </p>
                <Graphique
                  type="lignes"
                  points={points}
                  series={[{ cle: 'charge', nom: 'Charge max', couleur: 'var(--g-orange)' }]}
                  format={(v) => `${formatNombre(v)} kg`}
                  formatAxe={(v) => formatNombre(v)}
                  domaine={['auto', 'auto']}
                  description={`Charge maximale par séance pour ${nom}`}
                />
              </Card>

              <Card titre="Volume par séance" icone={TrendingUp} accent="var(--orange)">
                {modeExemple && <span className="pastille pastille-exemple">Exemple</span>}
                <p className="chiffre">
                  {formatNombre(seances.at(-1)!.volume)}
                  <small> kg</small>
                </p>
                <p className="carte-texte">Dernière séance (répétitions × charge, toutes séries).</p>
                <Graphique
                  type="barres"
                  points={points}
                  series={[{ cle: 'volume', nom: 'Volume', couleur: 'var(--g-orange)' }]}
                  format={(v) => `${formatNombre(v)} kg`}
                  formatAxe={(v) => (v >= 1000 ? `${formatNombre(Math.round(v / 100) / 10)} t` : String(v))}
                  description={`Volume par séance pour ${nom}`}
                />
              </Card>
            </>
          )}
        </>
      )}
    </>
  )
}
