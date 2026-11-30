import { motion } from 'framer-motion'

interface SparklineProps {
  valeurs: number[]
  couleur?: string
  hauteur?: number
}

/** Petite courbe de tendance sans axes (les vrais graphiques arrivent au lot 4). */
export function Sparkline({ valeurs, couleur = 'var(--bleu)', hauteur = 48 }: SparklineProps) {
  if (valeurs.length < 2) return null
  const largeur = 300
  const min = Math.min(...valeurs)
  const max = Math.max(...valeurs)
  const ecart = max - min || 1
  const marge = 4
  const points = valeurs.map((v, i) => {
    const x = (i / (valeurs.length - 1)) * largeur
    const y = marge + (1 - (v - min) / ecart) * (hauteur - 2 * marge)
    return `${x.toFixed(1)},${y.toFixed(1)}`
  })
  const dernier = points[points.length - 1].split(',').map(Number)

  return (
    <svg className="sparkline" viewBox={`0 0 ${largeur} ${hauteur}`} preserveAspectRatio="none" aria-hidden>
      <motion.polyline
        points={points.join(' ')}
        fill="none"
        stroke={couleur}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
      />
      <circle cx={dernier[0]} cy={dernier[1]} r="4" fill={couleur} vectorEffect="non-scaling-stroke" />
    </svg>
  )
}
