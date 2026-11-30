// Edge Function « import-sante »
// Reçoit le JSON envoyé par le raccourci iOS et l'enregistre dans sante_jour /
// entrainements (via la fonction SQL importer_sante), puis coche les objectifs.
//
// Format (chaque mesure est un dictionnaire, sans liste imbriquée) :
//   pas, kcal_actives        { "watch": { "AAAA-MM-JJ HH": n }, "iphone": { … } }
//   kcal_conso, proteines,
//   glucides, lipides,
//   fc_repos, vfc, poids     { "AAAA-MM-JJ": n }
//   sommeil                  { "AAAA-MM-JJ": minutes }   (jour du réveil)
//   entrainements            { "AAAA-MM-JJ HH:mm": "type" }
// Toute clé absente, vide ou illisible est ignorée sans erreur.
// Voir exemple.json. Ajouter ?simulation=1 à l'URL pour tester sans rien écrire.
//
// Secrets Supabase nécessaires (Edge Functions > Secrets) :
//   IMPORT_SANTE_CLE      clé partagée avec le raccourci (en-tête x-cle-sante)
//   IMPORT_SANTE_USER_ID  UID du compte (Authentication > Users)
// SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY sont fournis automatiquement.
// La vérification JWT doit être désactivée pour cette fonction.

import { createClient } from 'npm:@supabase/supabase-js@2'

// ===== logique pure (testable) =====

type Dict = Record<string, unknown>

export interface JourImporte {
  date: string
  pas: number | null
  kcal_actives: number | null
  sommeil_min: number | null
  coucher: null
  lever: null
  fc_repos: number | null
  vfc: number | null
  kcal_conso: number | null
  proteines: number | null
  glucides: number | null
  lipides: number | null
  poids: number | null
  entrainements: { type: string; duree_min: null; kcal: null; fc_moy: null }[]
}

const MAX_JOURS = 7

/** 5401, "5401", "5 401", "74,2", "74.2 kg" → nombre ; vide ou illisible → null. */
export function nombre(v: unknown): number | null {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null
  if (typeof v !== 'string') return null
  const m = v.replace(/[\s  ]/g, '').replace(',', '.').match(/-?\d+(?:\.\d+)?/)
  return m ? Number(m[0]) : null
}

/** Date AAAA-MM-JJ au début d'une clé, si elle existe vraiment (pas de 31 février). */
export function dateDeCle(cle: string): string | null {
  const m = cle.trim().match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!m) return null
  const [a, mo, j] = [Number(m[1]), Number(m[2]), Number(m[3])]
  const d = new Date(Date.UTC(a, mo - 1, j))
  return d.getUTCFullYear() === a && d.getUTCMonth() === mo - 1 && d.getUTCDate() === j ? `${m[1]}-${m[2]}-${m[3]}` : null
}

/** Paires (clé, valeur) d'un dictionnaire ; rien si ce n'est pas un dictionnaire. */
function entrees(v: unknown): [string, unknown][] {
  return v && typeof v === 'object' && !Array.isArray(v) ? Object.entries(v as Dict) : []
}

const arrondi = (n: number, decimales = 0) => Math.round(n * 10 ** decimales) / 10 ** decimales

/**
 * Dédoublonnage des valeurs horaires multi-sources (pas, kcal actives).
 * Pour chaque heure : maximum entre les sources. Puis somme des heures par date.
 */
export function totalParJour(sources: unknown): Map<string, number> {
  // date → heure → source → valeur
  const grille = new Map<string, Map<number, Map<string, number>>>()
  for (const [source, valeurs] of entrees(sources)) {
    for (const [cle, brut] of entrees(valeurs)) {
      const date = dateDeCle(cle)
      const h = Number(cle.trim().match(/^\d{4}-\d{2}-\d{2}[ T](\d{1,2})/)?.[1])
      const v = nombre(brut)
      if (!date || !Number.isInteger(h) || h > 23 || v === null || v < 0) continue
      const heures = grille.get(date) ?? new Map<number, Map<string, number>>()
      grille.set(date, heures)
      const parSource = heures.get(h) ?? new Map<string, number>()
      heures.set(h, parSource)
      parSource.set(source, (parSource.get(source) ?? 0) + v)
    }
  }
  const totaux = new Map<string, number>()
  for (const [date, heures] of grille) {
    let total = 0
    for (const parSource of heures.values()) total += Math.max(...parSource.values())
    totaux.set(date, total)
  }
  return totaux
}

type Agregat = 'somme' | 'moyenne' | 'derniere'

/**
 * Dictionnaire { "AAAA-MM-JJ": valeur } → date → valeur.
 * Si plusieurs clés tombent le même jour (ex. "2026-12-01 08:00" et "2026-12-01 20:00"),
 * on les combine : somme (calories, macros, sommeil), moyenne (FC, VFC) ou dernière (poids).
 */
export function parJour(dict: unknown, agregat: Agregat): Map<string, number> {
  const groupes = new Map<string, { cle: string; v: number }[]>()
  for (const [cle, brut] of entrees(dict)) {
    const date = dateDeCle(cle)
    const v = nombre(brut)
    if (!date || v === null || v < 0) continue
    groupes.set(date, [...(groupes.get(date) ?? []), { cle: cle.trim(), v }])
  }
  const res = new Map<string, number>()
  for (const [date, liste] of groupes) {
    if (agregat === 'somme') res.set(date, liste.reduce((s, x) => s + x.v, 0))
    else if (agregat === 'moyenne') res.set(date, liste.reduce((s, x) => s + x.v, 0) / liste.length)
    else res.set(date, [...liste].sort((a, b) => a.cle.localeCompare(b.cle)).at(-1)!.v)
  }
  return res
}

/** { "AAAA-MM-JJ HH:mm": "type" } → date → liste des types. */
export function entrainementsParJour(dict: unknown): Map<string, string[]> {
  const res = new Map<string, string[]>()
  for (const [cle, brut] of entrees(dict).sort(([a], [b]) => a.localeCompare(b))) {
    const date = dateDeCle(cle)
    const type = typeof brut === 'string' ? brut.trim() : ''
    if (!date || !type) continue
    res.set(date, [...(res.get(date) ?? []), type])
  }
  return res
}

/** Transforme le JSON du raccourci en liste de jours prêts pour importer_sante(). */
export function preparerImport(corps: unknown): JourImporte[] {
  if (!corps || typeof corps !== 'object' || Array.isArray(corps)) throw new Error('Le corps doit être un objet JSON.')
  const c = corps as Dict

  const pas = totalParJour(c.pas)
  const kcal = totalParJour(c.kcal_actives)
  const journaliers = {
    sommeil_min: parJour(c.sommeil, 'somme'),
    kcal_conso: parJour(c.kcal_conso, 'somme'),
    proteines: parJour(c.proteines, 'somme'),
    glucides: parJour(c.glucides, 'somme'),
    lipides: parJour(c.lipides, 'somme'),
    fc_repos: parJour(c.fc_repos, 'moyenne'),
    vfc: parJour(c.vfc, 'moyenne'),
    poids: parJour(c.poids, 'derniere'),
  }
  const entrainements = entrainementsParJour(c.entrainements)

  // Une date est importée dès qu'au moins une mesure la concerne
  const dates = new Set<string>([...pas.keys(), ...kcal.keys(), ...entrainements.keys()])
  for (const m of Object.values(journaliers)) for (const d of m.keys()) dates.add(d)
  if (dates.size > MAX_JOURS) throw new Error(`Trop de dates (${dates.size}) : ${MAX_JOURS} au maximum par envoi.`)

  const val = (m: Map<string, number>, d: string, decimales = 1) => {
    const v = m.get(d)
    return v === undefined ? null : arrondi(v, decimales)
  }

  return [...dates].sort().map((date) => ({
    date,
    pas: val(pas, date, 0),
    kcal_actives: val(kcal, date),
    sommeil_min: val(journaliers.sommeil_min, date, 0),
    coucher: null,
    lever: null,
    fc_repos: val(journaliers.fc_repos, date),
    vfc: val(journaliers.vfc, date),
    kcal_conso: val(journaliers.kcal_conso, date),
    proteines: val(journaliers.proteines, date),
    glucides: val(journaliers.glucides, date),
    lipides: val(journaliers.lipides, date),
    poids: val(journaliers.poids, date, 2),
    entrainements: (entrainements.get(date) ?? []).map((type) => ({ type, duree_min: null, kcal: null, fc_moy: null })),
  }))
}

/** Comparaison en temps constant (évite de deviner la clé caractère par caractère). */
export function clesEgales(a: string, b: string): boolean {
  const ea = new TextEncoder().encode(a)
  const eb = new TextEncoder().encode(b)
  if (ea.length !== eb.length) return false
  let diff = 0
  for (let i = 0; i < ea.length; i++) diff |= ea[i] ^ eb[i]
  return diff === 0
}

// ===== fin logique pure =====

const repondre = (statut: number, corps: unknown) =>
  new Response(JSON.stringify(corps, null, 2), {
    status: statut,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  })

Deno.serve(async (req) => {
  if (req.method !== 'POST') return repondre(405, { erreur: 'Utilise la méthode POST.' })

  const cleAttendue = Deno.env.get('IMPORT_SANTE_CLE')
  const userId = Deno.env.get('IMPORT_SANTE_USER_ID')
  const url = Deno.env.get('SUPABASE_URL')
  const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!cleAttendue || !userId || !url || !service) {
    return repondre(500, { erreur: 'Configuration incomplète : secrets IMPORT_SANTE_CLE / IMPORT_SANTE_USER_ID manquants.' })
  }

  if (!clesEgales(req.headers.get('x-cle-sante') ?? '', cleAttendue)) {
    return repondre(401, { erreur: 'Clé invalide (en-tête x-cle-sante).' })
  }

  let jours: JourImporte[]
  try {
    const texte = await req.text()
    jours = preparerImport(texte.trim() ? JSON.parse(texte) : {})
  } catch (e) {
    return repondre(400, { erreur: e instanceof SyntaxError ? 'JSON invalide.' : (e as Error).message })
  }

  // Rien d'exploitable : pas une erreur (ex. journée sans données)
  if (jours.length === 0) return repondre(200, { ok: true, jours: [] })

  // ?simulation=1 : renvoie ce qui serait enregistré, sans rien écrire (pour tester)
  if (new URL(req.url).searchParams.get('simulation') === '1') {
    return repondre(200, { ok: true, simulation: true, jours })
  }

  const supabase = createClient(url, service, { auth: { persistSession: false } })
  const { error } = await supabase.rpc('importer_sante', { p_user_id: userId, p_jours: jours })
  if (error) return repondre(500, { erreur: `Échec de l'enregistrement : ${error.message}` })

  // Résumé lisible dans Raccourcis (action « Afficher le résultat »)
  return repondre(200, {
    ok: true,
    jours: jours.map((j) => ({
      date: j.date,
      pas: j.pas,
      kcal_actives: j.kcal_actives,
      sommeil_min: j.sommeil_min,
      entrainements: j.entrainements.map((e) => e.type),
    })),
  })
})
