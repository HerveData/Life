import type { ReactNode } from 'react'
import { Activity, Flame, Footprints, Info, ListChecks, Moon, Scale, Smile, Sparkles, Zap } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { Card } from '../../components/Card'
import { Graphique, type PointGraphique } from '../../components/Graphique'
import { PageHeader } from '../../components/PageHeader'
import { useAujourdhui } from '../../hooks/useAujourdhui'
import { useStatistiques, type JourStat } from '../../hooks/useStatistiques'
import { formatNombre } from '../../lib/objectifs'
import { PERIODES, infosPeriode, moyenne, regrouper, type Periode } from '../../lib/periodes'
import { dureeSommeil } from '../../lib/sante'

const entier = (v: number) => formatNombre(Math.round(v))
const pourcent = (v: number) => `${Math.round(v)} %`
const heures = (v: number) => dureeSommeil(v * 60)
const surCinq = (v: number) => `${formatNombre(Math.round(v * 10) / 10)} / 5`
const ecart = (v: number) => {
  const r = Math.round(v * 10) / 10
  return `${r > 0 ? "+" : r < 0 ? "−" : ""}${formatNombre(Math.abs(r))} pt`
}

/** Carte d'un graphique : titre, chiffre clé, phrase, graphique. */
function CarteStat({
  titre,
  icone,
  accent,
  chiffre,
  phrase,
  exemple,
  children,
}: {
  titre: string
  icone: typeof Activity
  accent: string
  chiffre: string
  phrase?: string
  exemple: boolean
  children: ReactNode
}) {
  return (
    <Card titre={titre} icone={icone} accent={accent}>
      {exemple && <span className="pastille pastille-exemple">Exemple</span>}
      <p className="chiffre">{chiffre}</p>
      {phrase && <p className="carte-texte">{phrase}</p>}
      {children}
    </Card>
  )
}

/** Moyenne d'un champ par seau (jour ou semaine). */
function points(periode: Periode, jours: JourStat[], champs: Record<string, (j: JourStat) => number | null>) {
  return regrouper(periode, jours).map((s): PointGraphique => {
    const p: PointGraphique = { libelle: s.libelle, titre: s.titre }
    for (const [cle, lire] of Object.entries(champs)) {
      const m = moyenne(s.jours.map(lire))
      p[cle] = m === null ? null : Math.round(m * 10) / 10
    }
    return p
  })
}

const TRANCHES_SOMMEIL = [
  { nom: 'Moins de 6 h', min: 0, max: 360 },
  { nom: '6 à 7 h', min: 360, max: 420 },
  { nom: '7 à 8 h', min: 420, max: 480 },
  { nom: '8 h et plus', min: 480, max: Infinity },
]

export function Statistiques() {
  const auj = useAujourdhui()
  const [params, setParams] = useSearchParams()
  const periode = (PERIODES.some((p) => p.id === params.get('periode')) ? params.get('periode') : '30j') as Periode
  const { jours, exemple, ciblePas, chargement, erreur } = useStatistiques(periode, auj)
  const info = infosPeriode(periode)
  const parQuoi = info.parSemaine ? 'moyenne par jour, regroupée par semaine' : 'par jour'

  const moy = (lire: (j: JourStat) => number | null) => moyenne(jours.map(lire))

  // Chiffres clés
  const tauxMoyen = moy((j) => j.taux)
  const pasMoyen = moy((j) => j.pas)
  const sommeilMoyen = moy((j) => j.sommeil_min)
  const consoMoyenne = moy((j) => j.kcal_conso)
  const activesMoyenne = moy((j) => j.kcal_actives)
  const humeurMoyenne = moy((j) => j.humeur)
  const pesees = jours.filter((j) => j.poids !== null)
  const poidsDernier = pesees.at(-1)?.poids ?? null
  const poidsEcart = pesees.length >= 2 ? pesees.at(-1)!.poids! - pesees[0].poids! : null
  const joursPasAtteints = ciblePas ? jours.filter((j) => j.pas !== null && j.pas >= ciblePas).length : 0
  const joursAvecPas = jours.filter((j) => j.pas !== null).length

  // Croisement sommeil × humeur
  const tranches = TRANCHES_SOMMEIL.map((t) => {
    const js = jours.filter((j) => j.sommeil_min !== null && j.humeur !== null && j.sommeil_min >= t.min && j.sommeil_min < t.max)
    const m = moyenne(js.map((j) => j.humeur))
    return { libelle: t.nom.replace('Moins de ', '< ').replace(' et plus', ' +'), titre: `${t.nom} (${js.length} j)`, humeur: m === null ? null : Math.round(m * 10) / 10 }
  })
  const humeurBienDormi = moyenne(jours.filter((j) => (j.sommeil_min ?? 0) >= 420).map((j) => j.humeur))
  const humeurPeuDormi = moyenne(jours.filter((j) => j.sommeil_min !== null && j.sommeil_min < 420).map((j) => j.humeur))

  // Croisement sport × énergie
  const avec = jours.filter((j) => j.sport && j.energie !== null)
  const sans = jours.filter((j) => !j.sport && j.energie !== null)
  const energieAvec = moyenne(avec.map((j) => j.energie))
  const energieSans = moyenne(sans.map((j) => j.energie))
  const sportEnergie: PointGraphique[] = [
    { libelle: 'Avec séance', titre: `Jours avec séance (${avec.length} j)`, energie: energieAvec === null ? null : Math.round(energieAvec * 10) / 10 },
    { libelle: 'Sans séance', titre: `Jours sans séance (${sans.length} j)`, energie: energieSans === null ? null : Math.round(energieSans * 10) / 10 },
  ]

  const unExemple = exemple.taux || exemple.sante || exemple.journal
  const vide = (v: number | null, f: (n: number) => string) => (v === null ? '—' : f(v))

  return (
    <>
      <PageHeader titre="Statistiques" retour={{ vers: '/', libelle: 'Accueil' }} />

      <div className="segments segments-4" role="radiogroup" aria-label="Période">
        {PERIODES.map((p) => (
          <button
            key={p.id}
            type="button"
            role="radio"
            aria-checked={p.id === periode}
            className={`segment${p.id === periode ? ' actif' : ''}`}
            onClick={() => setParams(p.id === '30j' ? {} : { periode: p.id }, { replace: true })}
          >
            {p.libelle}
          </button>
        ))}
      </div>

      {erreur && (
        <Card>
          <p className="erreur" role="alert">
            {erreur}
          </p>
        </Card>
      )}

      {chargement ? (
        <Card>
          <p className="carte-texte">Chargement…</p>
        </Card>
      ) : (
        <>
          {unExemple && (
            <Card>
              <p className="carte-texte bandeau-info">
                <Info size={18} aria-hidden />
                Les cartes marquées « Exemple » n’ont pas encore de vraies données sur cette période : elles affichent des
                valeurs fictives pour montrer le rendu.
              </p>
            </Card>
          )}

          <CarteStat
            titre="Objectifs atteints"
            icone={ListChecks}
            accent="var(--vert)"
            chiffre={vide(tauxMoyen, (v) => pourcent(v * 100))}
            phrase={`Taux de réussite moyen, ${parQuoi}.`}
            exemple={exemple.taux}
          >
            <Graphique
              type="barres"
              points={points(periode, jours, { taux: (j) => (j.taux === null ? null : j.taux * 100) })}
              series={[{ cle: 'taux', nom: 'Objectifs atteints', couleur: 'var(--g-vert)' }]}
              format={pourcent}
              domaine={[0, 100]}
              description={`Taux de réussite des objectifs, moyenne ${vide(tauxMoyen, (v) => pourcent(v * 100))}`}
            />
          </CarteStat>

          <CarteStat
            titre="Pas"
            icone={Footprints}
            accent="var(--orange)"
            chiffre={vide(pasMoyen, entier)}
            phrase={
              ciblePas && joursAvecPas
                ? `Par jour en moyenne · objectif atteint ${joursPasAtteints} jour${joursPasAtteints > 1 ? 's' : ''} sur ${joursAvecPas}.`
                : 'Par jour en moyenne.'
            }
            exemple={exemple.sante}
          >
            <Graphique
              type="barres"
              points={points(periode, jours, { pas: (j) => j.pas })}
              series={[{ cle: 'pas', nom: 'Pas', couleur: 'var(--g-orange)' }]}
              format={entier}
              formatAxe={(v) => (v >= 1000 ? `${Math.round(v / 1000)} k` : String(v))}
              reference={ciblePas ? { valeur: ciblePas, libelle: `objectif ${entier(ciblePas)}` } : undefined}
              description={`Pas par jour, moyenne ${vide(pasMoyen, entier)}`}
            />
          </CarteStat>

          <CarteStat
            titre="Sommeil"
            icone={Moon}
            accent="var(--bleu)"
            chiffre={vide(sommeilMoyen, (v) => dureeSommeil(v))}
            phrase="Durée moyenne par nuit."
            exemple={exemple.sante}
          >
            <Graphique
              type="barres"
              points={points(periode, jours, { sommeil: (j) => (j.sommeil_min === null ? null : j.sommeil_min / 60) })}
              series={[{ cle: 'sommeil', nom: 'Sommeil', couleur: 'var(--g-bleu)' }]}
              format={heures}
              formatAxe={(v) => `${v} h`}
              reference={{ valeur: 7, libelle: '7 h' }}
              description={`Sommeil par nuit, moyenne ${vide(sommeilMoyen, (v) => dureeSommeil(v))}`}
            />
          </CarteStat>

          <CarteStat
            titre="Calories"
            icone={Flame}
            accent="var(--orange)"
            chiffre={vide(consoMoyenne, (v) => `${entier(v)} kcal`)}
            phrase={`Consommées par jour en moyenne${activesMoyenne !== null ? ` · ${entier(activesMoyenne)} kcal actives brûlées` : ''}.`}
            exemple={exemple.sante}
          >
            <Graphique
              type="lignes"
              points={points(periode, jours, { conso: (j) => j.kcal_conso, actives: (j) => j.kcal_actives })}
              series={[
                { cle: 'conso', nom: 'Consommées', couleur: 'var(--g-bleu)' },
                { cle: 'actives', nom: 'Actives', couleur: 'var(--g-orange)' },
              ]}
              format={(v) => `${entier(v)} kcal`}
              formatAxe={entier}
              domaine={[0, 'auto']}
              description="Calories consommées et calories actives par jour"
            />
          </CarteStat>

          <CarteStat
            titre="Poids"
            icone={Scale}
            accent="var(--bleu)"
            chiffre={vide(poidsDernier, (v) => `${formatNombre(v)} kg`)}
            phrase={
              poidsEcart === null
                ? 'Dernière pesée de la période.'
                : `${poidsEcart > 0 ? '+' : poidsEcart < 0 ? '−' : ''}${formatNombre(Math.abs(Math.round(poidsEcart * 10) / 10))} kg sur la période (${pesees.length} pesées).`
            }
            exemple={exemple.sante}
          >
            {pesees.length >= 2 ? (
              <Graphique
                type="lignes"
                points={points(periode, jours, { poids: (j) => j.poids })}
                series={[{ cle: 'poids', nom: 'Poids', couleur: 'var(--g-bleu)' }]}
                format={(v) => `${formatNombre(v)} kg`}
                formatAxe={(v) => formatNombre(v)}
                domaine={[
                  Math.floor(Math.min(...pesees.map((p) => p.poids!)) - 1),
                  Math.ceil(Math.max(...pesees.map((p) => p.poids!)) + 1),
                ]}
                description={`Courbe de poids, dernière valeur ${vide(poidsDernier, (v) => `${formatNombre(v)} kg`)}`}
              />
            ) : (
              <p className="carte-texte">Il faut au moins deux pesées pour tracer la courbe.</p>
            )}
          </CarteStat>

          <CarteStat
            titre="Humeur et énergie"
            icone={Smile}
            accent="var(--vert)"
            chiffre={vide(humeurMoyenne, surCinq)}
            phrase="Humeur moyenne (notes de 1 à 5)."
            exemple={exemple.journal}
          >
            <Graphique
              type="lignes"
              points={points(periode, jours, { humeur: (j) => j.humeur, energie: (j) => j.energie })}
              series={[
                { cle: 'humeur', nom: 'Humeur', couleur: 'var(--g-vert)' },
                { cle: 'energie', nom: 'Énergie', couleur: 'var(--g-violet)' },
              ]}
              format={surCinq}
              formatAxe={(v) => String(v)}
              domaine={[1, 5]}
              description="Humeur et énergie notées de 1 à 5"
            />
          </CarteStat>

          <CarteStat
            titre="Sommeil et humeur"
            icone={Sparkles}
            accent="var(--vert)"
            chiffre={
              humeurBienDormi !== null && humeurPeuDormi !== null
                ? ecart(humeurBienDormi - humeurPeuDormi)
                : '—'
            }
            phrase={
              humeurBienDormi !== null && humeurPeuDormi !== null
                ? `Humeur ${surCinq(humeurBienDormi)} après 7 h de sommeil ou plus, contre ${surCinq(humeurPeuDormi)} en dessous.`
                : 'Pas assez de jours avec sommeil et humeur pour comparer.'
            }
            exemple={exemple.sante || exemple.journal}
          >
            <Graphique
              type="barres"
              points={tranches}
              series={[{ cle: 'humeur', nom: 'Humeur moyenne', couleur: 'var(--g-vert)' }]}
              format={surCinq}
              formatAxe={(v) => String(v)}
              domaine={[0, 5]}
              description="Humeur moyenne selon la durée de sommeil"
            />
          </CarteStat>

          <CarteStat
            titre="Sport et énergie"
            icone={Zap}
            accent="var(--violet)"
            chiffre={
              energieAvec !== null && energieSans !== null
                ? ecart(energieAvec - energieSans)
                : '—'
            }
            phrase={
              energieAvec !== null && energieSans !== null
                ? `Énergie ${surCinq(energieAvec)} les jours avec séance, contre ${surCinq(energieSans)} sans séance.`
                : 'Pas assez de jours avec et sans séance pour comparer.'
            }
            exemple={exemple.sante || exemple.journal}
          >
            <Graphique
              type="barres"
              points={sportEnergie}
              series={[{ cle: 'energie', nom: 'Énergie moyenne', couleur: 'var(--g-violet)' }]}
              format={surCinq}
              formatAxe={(v) => String(v)}
              domaine={[0, 5]}
              description="Énergie moyenne avec et sans séance de sport"
            />
          </CarteStat>
        </>
      )}
    </>
  )
}
