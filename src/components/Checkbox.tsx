import { motion } from 'framer-motion'
import { vibrer } from '../lib/haptique'

interface CheckboxProps {
  fait: boolean
  /** Progression partielle 0…1 (objectifs chiffrés), affichée en arc. */
  progression?: number
  accent?: string
  libelle: string
  /** Absent = lecture seule (ex. chose notable, cochée automatiquement). */
  onBasculer?: () => void
}

const TAILLE = 30
const RAYON = 13
const PERIMETRE = 2 * Math.PI * RAYON

/** Coche ronde animée, zone de toucher de 44 px. */
export function Checkbox({ fait, progression = 0, accent = 'var(--vert)', libelle, onBasculer }: CheckboxProps) {
  const toucher = () => {
    if (!onBasculer) return
    if (!fait) vibrer()
    onBasculer()
  }

  return (
    <button
      type="button"
      className="coche"
      role="checkbox"
      aria-checked={fait}
      aria-label={libelle}
      aria-readonly={!onBasculer}
      onClick={toucher}
      tabIndex={onBasculer ? 0 : -1}
    >
      <motion.svg
        width={TAILLE}
        height={TAILLE}
        viewBox="0 0 30 30"
        aria-hidden
        animate={{ scale: fait ? [1, 1.15, 1] : 1 }}
        transition={{ duration: 0.3 }}
      >
        <circle cx="15" cy="15" r={RAYON} fill="none" stroke="var(--piste)" strokeWidth="2.5" />
        {!fait && progression > 0 && (
          <motion.circle
            cx="15"
            cy="15"
            r={RAYON}
            fill="none"
            stroke={accent}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray={PERIMETRE}
            animate={{ strokeDashoffset: PERIMETRE * (1 - Math.min(1, progression)) }}
            transition={{ duration: 0.3 }}
            transform="rotate(-90 15 15)"
          />
        )}
        <motion.circle
          cx="15"
          cy="15"
          r="14"
          fill={accent}
          initial={false}
          animate={{ scale: fait ? 1 : 0, opacity: fait ? 1 : 0 }}
          transition={{ duration: 0.2 }}
          style={{ originX: '50%', originY: '50%' }}
        />
        <motion.path
          d="M9 15.5 L13.2 19.5 L21 11"
          fill="none"
          stroke="#fff"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={false}
          animate={{ pathLength: fait ? 1 : 0, opacity: fait ? 1 : 0 }}
          transition={{ duration: 0.25, delay: fait ? 0.08 : 0 }}
        />
      </motion.svg>
    </button>
  )
}
