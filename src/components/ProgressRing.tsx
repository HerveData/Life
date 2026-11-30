import type { ReactNode } from 'react'
import { motion } from 'framer-motion'

interface ProgressRingProps {
  /** Progression de 0 à 1. */
  valeur: number
  taille?: number
  epaisseur?: number
  couleur?: string
  children?: ReactNode
}

/** Anneau qui se remplit (animation 400 ms). */
export function ProgressRing({ valeur, taille = 96, epaisseur = 10, couleur = 'var(--vert)', children }: ProgressRingProps) {
  const rayon = (taille - epaisseur) / 2
  const perimetre = 2 * Math.PI * rayon
  const v = Math.min(1, Math.max(0, valeur))

  return (
    <div className="anneau" style={{ width: taille, height: taille }}>
      <svg width={taille} height={taille} viewBox={`0 0 ${taille} ${taille}`} aria-hidden>
        <circle cx={taille / 2} cy={taille / 2} r={rayon} fill="none" stroke="var(--piste)" strokeWidth={epaisseur} />
        <motion.circle
          cx={taille / 2}
          cy={taille / 2}
          r={rayon}
          fill="none"
          stroke={couleur}
          strokeWidth={epaisseur}
          strokeLinecap="round"
          strokeDasharray={perimetre}
          initial={{ strokeDashoffset: perimetre }}
          animate={{ strokeDashoffset: perimetre * (1 - v) }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
          transform={`rotate(-90 ${taille / 2} ${taille / 2})`}
        />
      </svg>
      {children && <div className="anneau-centre">{children}</div>}
    </div>
  )
}
