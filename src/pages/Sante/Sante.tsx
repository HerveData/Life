import { HeartPulse, Moon, RefreshCw, Scale } from 'lucide-react'
import { Navigate, useSearchParams } from 'react-router-dom'
import { Card } from '../../components/Card'
import { NavigationJour } from '../../components/NavigationJour'
import { PageHeader } from '../../components/PageHeader'
import { Sparkline } from '../../components/Sparkline'
import { useAujourdhui } from '../../hooks/useAujourdhui'
import { usePoids, useSanteJour } from '../../hooks/useSante'
import { dateCourte, libelleJour } from '../../lib/dates'
import { formatNombre } from '../../lib/objectifs'
import { LIEN_RACCOURCI, NOM_RACCOURCI, dureeSommeil, heureCourte, momentImport } from '../../lib/sante'

const ACCENT = 'var(--bleu)'

export function Sante() {
  const auj = useAujourdhui()
  const [params, setParams] = useSearchParams()
  const date = params.get('date') ?? auj
  const { sante, chargement, erreur } = useSanteJour(date)
  const pesees = usePoids(date)

  if (date > auj || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return <Navigate to="/sante" replace />

  const allerA = (d: string) => setParams(d === auj ? {} : { date: d }, { replace: true })
  const dernierePesee = pesees[pesees.length - 1]

  return (
    <>
      <PageHeader
        surTitre={libelleJour(date, auj)}
        titre="Santé"
        actions={
          <a className="bouton-icone" href={LIEN_RACCOURCI} aria-label={`Synchroniser (lance le raccourci « ${NOM_RACCOURCI} »)`}>
            <RefreshCw size={22} />
          </a>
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

      {chargement ? (
        <Card>
          <p className="carte-texte">Chargement…</p>
        </Card>
      ) : !sante ? (
        <Card titre="Pas encore de données" icone={HeartPulse} accent={ACCENT}>
          <p className="carte-texte">
            Rien n’a été importé pour ce jour. Le raccourci « {NOM_RACCOURCI} » s’exécute chaque soir à 23 h 30 ; tu
            peux aussi le lancer avec le bouton de synchronisation en haut à droite.
          </p>
        </Card>
      ) : (
        <>
          <Card titre="Sommeil" icone={Moon} accent={ACCENT}>
            {sante.sommeil_min === null ? (
              <p className="carte-texte">Pas de données de sommeil.</p>
            ) : (
              <>
                <p className="chiffre">{dureeSommeil(sante.sommeil_min)}</p>
                {(sante.coucher || sante.lever) && (
                  <p className="carte-texte">
                    Coucher {heureCourte(sante.coucher)} · Lever {heureCourte(sante.lever)}
                  </p>
                )}
              </>
            )}
          </Card>

          <Card titre="Cœur" icone={HeartPulse} accent={ACCENT}>
            <div className="deux-chiffres">
              <div>
                <p className="chiffre">
                  {sante.fc_repos === null ? '—' : formatNombre(Math.round(sante.fc_repos))}
                  <small> bpm</small>
                </p>
                <p className="carte-texte">FC au repos</p>
              </div>
              <div>
                <p className="chiffre">
                  {sante.vfc === null ? '—' : formatNombre(Math.round(sante.vfc))}
                  <small> ms</small>
                </p>
                <p className="carte-texte">Variabilité (VFC)</p>
              </div>
            </div>
          </Card>
        </>
      )}

      <Card titre="Poids" icone={Scale} accent={ACCENT}>
        {dernierePesee ? (
          <>
            <p className="chiffre">
              {formatNombre(dernierePesee.poids)}
              <small> kg</small>
            </p>
            <p className="carte-texte">
              {dernierePesee.date === date ? 'Pesée du jour' : `Dernière pesée le ${dateCourte(dernierePesee.date)}`}
              {pesees.length >= 2 && ` · ${pesees.length} pesées sur 90 jours`}
            </p>
            <Sparkline valeurs={pesees.map((p) => p.poids)} couleur={ACCENT} />
          </>
        ) : (
          <p className="carte-texte">Aucune pesée sur les 90 derniers jours.</p>
        )}
      </Card>

      {sante && <p className="note-bas">Importé le {momentImport(sante.importe_le)}</p>}
    </>
  )
}
