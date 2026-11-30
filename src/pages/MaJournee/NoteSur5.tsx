import { motion } from 'framer-motion'

interface NoteSur5Props {
  libelle: string
  valeur: number | null
  /** Symbole de chaque niveau (1 à 5). */
  symboles: string[]
  onChoisir: (v: number | null) => void
}

/** Note de 1 à 5 (humeur, énergie). Toucher la note choisie l'efface. */
export function NoteSur5({ libelle, valeur, symboles, onChoisir }: NoteSur5Props) {
  return (
    <fieldset className="note">
      <legend className="note-libelle">{libelle}</legend>
      <div className="note-choix">
        {symboles.map((s, i) => {
          const n = i + 1
          const actif = valeur === n
          return (
            <motion.button
              key={n}
              type="button"
              className={`note-bouton${actif ? ' actif' : ''}`}
              aria-pressed={actif}
              aria-label={`${libelle} ${n} sur 5`}
              whileTap={{ scale: 0.9 }}
              onClick={() => onChoisir(actif ? null : n)}
            >
              {s}
            </motion.button>
          )
        })}
      </div>
    </fieldset>
  )
}
