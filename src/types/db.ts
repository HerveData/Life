/** Types des tables Supabase (voir supabase/migrations). Dates au format 'YYYY-MM-DD'. */

export type TypeObjectif = 'case' | 'valeur' | 'texte'

export interface Objectif {
  id: string
  user_id: string
  nom: string
  icone: string
  type: TypeObjectif
  cible: number
  unite: string | null
  /** Jours de la semaine concernés : 1 = lundi … 7 = dimanche. */
  jours: number[]
  source_sante: SourceSante | null
  ordre: number
  actif: boolean
  cree_le: string
  retire_le: string | null
}

export interface SuiviObjectif {
  id: string
  objectif_id: string
  date: string
  valeur: number
  cible_du_jour: number
  fait: boolean
  /** true si la valeur vient de l'import Santé (coche automatique). */
  auto: boolean
}

export type SourceSante = 'pas' | 'musculation' | 'cardio'

/** Une journée importée depuis l'app Santé (lecture seule dans l'app). */
export interface SanteJour {
  date: string
  pas: number | null
  kcal_actives: number | null
  /** Nuit qui se termine ce jour-là. */
  sommeil_min: number | null
  /** 'HH:MM:SS' */
  coucher: string | null
  lever: string | null
  fc_repos: number | null
  vfc: number | null
  kcal_conso: number | null
  proteines: number | null
  glucides: number | null
  lipides: number | null
  poids: number | null
  importe_le: string
}

export type NatureTache = 'tache' | 'controle' | 'rendu'
export type CategorieTache = 'cours' | 'alternance' | 'projet'

export interface Tache {
  id: string
  titre: string
  nature: NatureTache
  categorie: CategorieTache
  /** 1 haute, 2 normale, 3 basse */
  priorite: 1 | 2 | 3
  echeance: string | null
  faite: boolean
  faite_le: string | null
  notes: string | null
  cree_le: string
}

/** Une série de musculation saisie à la main. */
export interface MuscuSerie {
  id: string
  date: string
  exercice: string
  serie: number
  reps: number
  charge_kg: number
}

/** Cibles nutritionnelles quotidiennes. */
export interface ObjectifsNutrition {
  kcal: number | null
  proteines: number | null
  glucides: number | null
  lipides: number | null
}

export interface Entrainement {
  id: string
  date: string
  type: string
  categorie: 'musculation' | 'cardio' | 'autre'
  duree_min: number | null
  kcal: number | null
  fc_moy: number | null
}

export interface Journal {
  date: string
  chose_notable: string | null
  humeur: number | null
  energie: number | null
}
