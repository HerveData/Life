import { useEffect, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

export interface SerieGraphique {
  cle: string
  nom: string
  /** Variable CSS validée pour les graphiques, ex. 'var(--g-vert)'. */
  couleur: string
}

export interface PointGraphique {
  /** Étiquette courte de l'axe X. */
  libelle: string
  /** Titre de l'infobulle et ligne du tableau. */
  titre: string
  [cle: string]: string | number | null
}

interface GraphiqueProps {
  type: 'barres' | 'lignes'
  points: PointGraphique[]
  series: SerieGraphique[]
  /** Valeur lisible pour l'infobulle et le tableau. */
  format: (v: number) => string
  formatAxe?: (v: number) => string
  domaine?: [number | 'auto' | 'dataMin', number | 'auto' | 'dataMax']
  reference?: { valeur: number; libelle: string }
  /** Résumé pour les lecteurs d'écran. */
  description: string
  hauteur?: number
}

const AXE = { fontSize: 11, fill: 'var(--texte-2)' }

function useAnimationsReduites() {
  const requete = '(prefers-reduced-motion: reduce)'
  const [reduites, setReduites] = useState(() => window.matchMedia(requete).matches)
  useEffect(() => {
    const mq = window.matchMedia(requete)
    const changer = () => setReduites(mq.matches)
    mq.addEventListener('change', changer)
    return () => mq.removeEventListener('change', changer)
  }, [])
  return reduites
}

/**
 * Graphique d'une carte de statistiques : une seule échelle verticale,
 * barres fines arrondies ou courbes de 2 px, infobulle au toucher,
 * légende dès 2 séries et tableau des valeurs dépliable.
 */
export function Graphique({
  type,
  points,
  series,
  format,
  formatAxe = format,
  domaine,
  reference,
  description,
  hauteur = 180,
}: GraphiqueProps) {
  const animer = !useAnimationsReduites()

  const infobulle = ({ active, payload }: { active?: boolean; payload?: readonly { payload?: unknown }[] }) => {
    if (!active || !payload?.length) return null
    const point = payload[0].payload as PointGraphique
    return (
      <div className="infobulle">
        <p className="infobulle-titre">{point.titre}</p>
        {series.map((s) => {
          const v = point[s.cle]
          return (
            <p key={s.cle} className="infobulle-ligne">
              {series.length > 1 && <span className="pastille-serie" style={{ background: s.couleur }} />}
              {series.length > 1 && <span>{s.nom}</span>}
              <strong>{typeof v === 'number' ? format(v) : '—'}</strong>
            </p>
          )
        })}
      </div>
    )
  }

  const communs = (
    <>
      <CartesianGrid vertical={false} stroke="var(--separateur)" />
      <XAxis
        dataKey="libelle"
        tick={AXE}
        tickLine={false}
        axisLine={false}
        interval="preserveStartEnd"
        minTickGap={18}
      />
      <YAxis
        tick={AXE}
        tickLine={false}
        axisLine={false}
        width={44}
        tickFormatter={formatAxe}
        domain={domaine}
        allowDecimals={false}
      />
      <Tooltip
        content={infobulle}
        cursor={type === 'barres' ? { fill: 'var(--piste)' } : { stroke: 'var(--texte-2)', strokeWidth: 1 }}
        isAnimationActive={false}
      />
      {reference && (
        <ReferenceLine
          y={reference.valeur}
          stroke="var(--texte-2)"
          strokeDasharray="4 4"
          label={{ value: reference.libelle, position: 'insideTopRight', fontSize: 11, fill: 'var(--texte-2)' }}
        />
      )}
    </>
  )

  return (
    <div className="graphique">
      {series.length > 1 && (
        <ul className="legende">
          {series.map((s) => (
            <li key={s.cle}>
              <span className="pastille-serie" style={{ background: s.couleur }} />
              {s.nom}
            </li>
          ))}
        </ul>
      )}
      <div role="img" aria-label={description}>
        <ResponsiveContainer width="100%" height={hauteur}>
          {type === 'barres' ? (
            <BarChart data={points} margin={{ top: 8, right: 4, bottom: 0, left: -8 }} barCategoryGap="22%">
              {communs}
              {series.map((s) => (
                <Bar
                  key={s.cle}
                  dataKey={s.cle}
                  name={s.nom}
                  fill={s.couleur}
                  radius={[4, 4, 0, 0]}
                  maxBarSize={28}
                  isAnimationActive={animer}
                  animationDuration={400}
                />
              ))}
            </BarChart>
          ) : (
            <LineChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: -8 }}>
              {communs}
              {series.map((s) => (
                <Line
                  key={s.cle}
                  dataKey={s.cle}
                  name={s.nom}
                  type="monotone"
                  stroke={s.couleur}
                  strokeWidth={2}
                  dot={points.length <= 31 ? { r: 3, fill: s.couleur, strokeWidth: 0 } : false}
                  activeDot={{ r: 5, stroke: 'var(--carte)', strokeWidth: 2 }}
                  connectNulls
                  isAnimationActive={animer}
                  animationDuration={400}
                />
              ))}
            </LineChart>
          )}
        </ResponsiveContainer>
      </div>
      <details className="tableau-graphique">
        <summary>Voir les valeurs</summary>
        <div className="tableau-defilant">
          <table>
            <thead>
              <tr>
                <th scope="col">Période</th>
                {series.map((s) => (
                  <th key={s.cle} scope="col">
                    {s.nom}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {points.map((p) => (
                <tr key={p.titre}>
                  <th scope="row">{p.titre}</th>
                  {series.map((s) => {
                    const v = p[s.cle]
                    return <td key={s.cle}>{typeof v === 'number' ? format(v) : '—'}</td>
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  )
}
