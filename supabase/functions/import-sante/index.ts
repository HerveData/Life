// Edge Function « import-sante »
// Reçoit le JSON envoyé par le raccourci iOS et l'enregistre dans sante_jour /
// entrainements (via la fonction SQL importer_sante), puis coche les objectifs.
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
  coucher: string | null
  lever: string | null
  fc_repos: number | null
  vfc: number | null
  kcal_conso: number | null
  proteines: number | null
  glucides: number | null
  lipides: number | null
  poids: number | null
  entrainements: { type: string; duree_min: number | null; kcal: number | null; fc_moy: number | null }[]
}

const RE_DATE = /^\d{4}-\d{2}-\d{2}$/
const MAX_JOURS = 7

/** 5401, "5401", "5 401", "74,2", "74.2 kg" → nombre ; sinon null. */
export function nombre(v: unknown): number | null {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null
  if (typeof v !== 'string') return null
  const m = v.replace(/[\s  ]/g, '').replace(',', '.').match(/-?\d+(?:\.\d+)?/)
  return m ? Number(m[0]) : null
}

/** "23:40", "7h12", "2026-12-01T07:12:00", "1 déc. 2026 à 07:12" → "HH:MM" ; sinon null. */
export function heure(v: unknown): string | null {
  if (typeof v !== 'string') return null
  const m = v.match(/(\d{1,2})[:h](\d{2})/)
  if (!m) return null
  const h = Number(m[1])
  const min = Number(m[2])
  if (h > 23 || min > 59) return null
  return `${String(h).padStart(2, '0')}:${m[2]}`
}

/** Durée en minutes : nombre de minutes, ou "1:02:00" / "62:30" (h:mm:ss ou mm:ss). */
export function minutes(v: unknown): number | null {
  if (typeof v === 'string' && /^\d+:\d{2}(:\d{2})?$/.test(v.trim())) {
    const p = v.trim().split(':').map(Number)
    return p.length === 3 ? p[0] * 60 + p[1] + p[2] / 60 : p[0] + p[1] / 60
  }
  return nombre(v)
}

const arrondi = (n: number, decimales = 0) => Math.round(n * 10 ** decimales) / 10 ** decimales

/**
 * Dédoublonnage des valeurs horaires multi-sources.
 * `sources` = { watch: { "2026-12-01 08": 523, … }, iphone: { … } }
 * Pour chaque heure : maximum entre les sources. Puis somme des heures par date.
 * Résultat : date → total.
 */
export function totalParJour(sources: unknown): Map<string, number> {
  // date → heure → source → valeur
  const grille = new Map<string, Map<number, Map<string, number>>>()
  if (sources && typeof sources === 'object') {
    for (const [source, valeurs] of Object.entries(sources as Dict)) {
      if (!valeurs || typeof valeurs !== 'object') continue
      for (const [cle, brut] of Object.entries(valeurs as Dict)) {
        const m = cle.trim().match(/^(\d{4}-\d{2}-\d{2})[ T](\d{1,2})/)
        const v = nombre(brut)
        if (!m || v === null || v < 0) continue
        const h = Number(m[2])
        if (h > 23) continue
        const heures = grille.get(m[1]) ?? new Map<number, Map<string, number>>()
        grille.set(m[1], heures)
        const parSource = heures.get(h) ?? new Map<string, number>()
        heures.set(h, parSource)
        parSource.set(source, (parSource.get(source) ?? 0) + v)
      }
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

/** Transforme le JSON du raccourci en liste de jours prêts pour importer_sante(). */
export function preparerImport(corps: unknown): JourImporte[] {
  if (!corps || typeof corps !== 'object' || Array.isArray(corps)) throw new Error('Le corps doit être un objet JSON.')
  const c = corps as Dict
  const jours = Array.isArray(c.jours) ? (c.jours as unknown[]) : []
  const pas = 'pas' in c ? totalParJour(c.pas) : null
  const kcal = 'kcal_actives' in c ? totalParJour(c.kcal_actives) : null

  // Dates concernées : celles de « jours » et celles des valeurs horaires
  const parDate = new Map<string, Dict>()
  for (const j of jours) {
    if (!j || typeof j !== 'object') throw new Error('Chaque élément de « jours » doit être un objet.')
    const date = String((j as Dict).date ?? '').trim()
    if (!RE_DATE.test(date)) throw new Error(`Date invalide dans « jours » : « ${date} » (format attendu AAAA-MM-JJ).`)
    parDate.set(date, j as Dict)
  }
  for (const d of [...(pas?.keys() ?? []), ...(kcal?.keys() ?? [])]) if (!parDate.has(d)) parDate.set(d, {})

  if (parDate.size === 0) throw new Error('Aucune date à importer.')
  if (parDate.size > MAX_JOURS) throw new Error(`Trop de dates (${parDate.size}) : ${MAX_JOURS} au maximum par envoi.`)

  return [...parDate.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, j]) => {
      const entr = Array.isArray(j.entrainements) ? (j.entrainements as unknown[]) : []
      return {
        date,
        // Bloc horaire présent mais aucune heure ce jour-là → 0 ; bloc absent → vide
        pas: pas ? arrondi(pas.get(date) ?? 0) : null,
        kcal_actives: kcal ? arrondi(kcal.get(date) ?? 0, 1) : null,
        sommeil_min: (() => {
          const v = minutes(j.sommeil_min)
          return v === null ? null : arrondi(v)
        })(),
        coucher: heure(j.coucher),
        lever: heure(j.lever),
        fc_repos: nombre(j.fc_repos),
        vfc: nombre(j.vfc),
        kcal_conso: nombre(j.kcal_conso),
        proteines: nombre(j.proteines),
        glucides: nombre(j.glucides),
        lipides: nombre(j.lipides),
        poids: nombre(j.poids),
        entrainements: entr
          .filter((e): e is Dict => Boolean(e) && typeof e === 'object')
          .map((e) => ({
            type: String(e.type ?? '').trim() || 'Autre',
            duree_min: (() => {
              const v = minutes(e.duree_min)
              return v === null ? null : arrondi(v, 1)
            })(),
            kcal: nombre(e.kcal),
            fc_moy: nombre(e.fc_moy),
          })),
      }
    })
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
    jours = preparerImport(await req.json())
  } catch (e) {
    return repondre(400, { erreur: e instanceof Error ? e.message : 'JSON invalide.' })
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
      entrainements: j.entrainements.length,
    })),
  })
})
