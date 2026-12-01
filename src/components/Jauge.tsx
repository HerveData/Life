import { motion } from 'framer-motion'
import { formatNombre } from '../lib/objectifs'

interface JaugeProps {
  libelle: string
  valeur: number | null
  cible: number | null
  unite: string
  couleur?: string
}

/** Barre horizontale « 112 / 140 g » qui se remplit (400 ms). */
export function Jauge({ libelle, valeur, cible, unite, couleur = 'var(--g-orange)' }: JaugeProps) {
  const ratio = valeur !== null && cible ? valeur / cible : 0
  return (
    <div className="jauge">
      <div className="jauge-texte">
        <span>{libelle}</span>
        <span className="jauge-valeurs">
          <strong>{valeur === null ? '—' : formatNombre(Math.round(valeur))}</strong>
          {cible ? ` / ${formatNombre(cible)}` : ''} {unite}
          {valeur !== null && cible ? <span className="jauge-pourcent"> · {Math.round(ratio * 100)} %</span> : null}
        </span>
      </div>
      {cible ? (
        <div
          className="jauge-piste"
          role="meter"
          aria-label={libelle}
          aria-valuemin={0}
          aria-valuemax={cible}
          aria-valuenow={valeur ?? 0}
        >
          <motion.div
            className="jauge-barre"
            style={{ background: couleur }}
            initial={{ width: 0 }}
            animate={{ width: `${Math.min(1, ratio) * 100}%` }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
          />
        </div>
      ) : null}
    </div>
  )
}
