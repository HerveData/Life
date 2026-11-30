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
  source_sante: 'pas' | 'musculation' | 'cardio' | null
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
}

export interface Journal {
  date: string
  chose_notable: string | null
  humeur: number | null
  energie: number | null
}
