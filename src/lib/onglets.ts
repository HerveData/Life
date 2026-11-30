import { BriefcaseBusiness, Dumbbell, HeartPulse, House, ListChecks, type LucideIcon } from 'lucide-react'

export interface Onglet {
  chemin: string
  libelle: string
  titre: string
  icone: LucideIcon
  /** Couleur d'accent du module (variable CSS). */
  accent: string
}

/** Les 5 onglets de la barre du bas, dans l'ordre. */
export const ONGLETS: Onglet[] = [
  { chemin: '/', libelle: 'Accueil', titre: 'Accueil', icone: House, accent: 'var(--or)' },
  { chemin: '/journee', libelle: 'Ma journée', titre: 'Ma journée', icone: ListChecks, accent: 'var(--vert)' },
  { chemin: '/sport', libelle: 'Sport', titre: 'Sport & Nutrition', icone: Dumbbell, accent: 'var(--orange)' },
  { chemin: '/sante', libelle: 'Santé', titre: 'Santé', icone: HeartPulse, accent: 'var(--bleu)' },
  { chemin: '/travail', libelle: 'Travail', titre: 'Travail', icone: BriefcaseBusiness, accent: 'var(--violet)' },
]
