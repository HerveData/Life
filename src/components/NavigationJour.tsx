import { ChevronLeft, ChevronRight } from 'lucide-react'
import { ajouterJours, dateLongue } from '../lib/dates'

interface NavigationJourProps {
  date: string
  /** Dernier jour accessible (aujourd'hui). */
  max: string
  onChange: (date: string) => void
}

/** ‹ lundi 30 novembre › */
export function NavigationJour({ date, max, onChange }: NavigationJourProps) {
  return (
    <nav className="navigation-jour" aria-label="Changer de jour">
      <button
        type="button"
        className="bouton-icone"
        onClick={() => onChange(ajouterJours(date, -1))}
        aria-label="Jour précédent"
      >
        <ChevronLeft size={24} />
      </button>
      <span className="navigation-jour-date">{dateLongue(date)}</span>
      <button
        type="button"
        className="bouton-icone"
        onClick={() => onChange(ajouterJours(date, 1))}
        disabled={date >= max}
        aria-label="Jour suivant"
      >
        <ChevronRight size={24} />
      </button>
    </nav>
  )
}
