import type { CSSProperties } from 'react'
import { ajouterJours, dateLongue, depuisISO } from '../../lib/dates'
import type { JourHistorique } from '../../hooks/useHistorique'

interface HeatmapProps {
  debut: string // un lundi
  fin: string // aujourd'hui
  jours: Map<string, JourHistorique>
  selection: string
  onSelection: (date: string) => void
}

/** Une colonne par semaine, une ligne par jour (lundi en haut). */
export function Heatmap({ debut, fin, jours, selection, onSelection }: HeatmapProps) {
  const semaines: string[][] = []
  for (let lundi = debut; lundi <= fin; lundi = ajouterJours(lundi, 7)) {
    semaines.push(Array.from({ length: 7 }, (_, i) => ajouterJours(lundi, i)))
  }

  const mois = semaines.map((s, i) => {
    const m = depuisISO(s[0]).getMonth()
    const precedent = i > 0 ? depuisISO(semaines[i - 1][0]).getMonth() : -1
    return m !== precedent ? depuisISO(s[0]).toLocaleDateString('fr-FR', { month: 'short' }) : ''
  })

  const style = { '--colonnes': semaines.length } as CSSProperties

  return (
    <div className="heatmap" style={style}>
      <div className="heatmap-mois" aria-hidden>
        {mois.map((m, i) => (
          <span key={i}>{m}</span>
        ))}
      </div>
      <div className="heatmap-grille" role="grid" aria-label="Taux de réussite par jour">
        {semaines.flat().map((d) => {
          if (d > fin) return <span key={d} className="heatmap-case vide" aria-hidden />
          const taux = jours.get(d)?.taux ?? null
          return (
            <button
              key={d}
              type="button"
              className={`heatmap-case${d === selection ? ' choisie' : ''}${taux === null ? ' sans-donnee' : ''}`}
              style={taux !== null ? ({ '--taux': taux } as CSSProperties) : undefined}
              onClick={() => onSelection(d)}
              aria-label={`${dateLongue(d)} : ${taux === null ? 'pas de données' : `${Math.round(taux * 100)} %`}`}
              aria-pressed={d === selection}
            />
          )
        })}
      </div>
      <div className="heatmap-legende" aria-hidden>
        <span>0 %</span>
        {[0, 0.25, 0.5, 0.75, 1].map((t) => (
          <span key={t} className="heatmap-case" style={{ '--taux': t } as CSSProperties} />
        ))}
        <span>100 %</span>
      </div>
    </div>
  )
}
