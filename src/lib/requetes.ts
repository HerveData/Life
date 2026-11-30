import type { PostgrestError } from '@supabase/supabase-js'

/**
 * Supabase renvoie au plus 1000 lignes par requête : on enchaîne les pages.
 * `requete(de, a)` doit appliquer `.range(de, a)` sur une requête triée.
 */
export async function toutesLesLignes<T>(requete: (de: number, a: number) => PromiseLike<unknown>): Promise<T[]> {
  const taille = 1000
  const lignes: T[] = []
  for (let de = 0; ; de += taille) {
    const { data, error } = (await requete(de, de + taille - 1)) as { data: T[] | null; error: PostgrestError | null }
    if (error) throw error
    lignes.push(...(data ?? []))
    if (!data || data.length < taille) return lignes
  }
}

/** Message d'erreur lisible. */
export function messageErreur(e: unknown): string {
  if (e && typeof e === 'object' && 'message' in e) {
    const message = String((e as { message: unknown }).message)
    if (/fetch|network/i.test(message)) return 'Pas de connexion réseau.'
    return message
  }
  return 'Erreur inattendue.'
}
