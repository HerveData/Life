import { ChartColumn } from 'lucide-react'
import { Card } from '../../components/Card'
import { Graphique, type PointGraphique } from '../../components/Graphique'
import { useNutritionPeriode } from '../../hooks/useSport'
import { ajouterJours, depuisISO } from '../../lib/dates'
import { jourExemple } from '../../lib/exemple'
import { formatNombre } from '../../lib/objectifs'
import { moyenne } from '../../lib/periodes'

const entier = (v: number) => formatNombre(Math.round(v))

/** Calories et protéines des 7 derniers jours (exemple si aucune donnée VirtualFood). */
export function GraphiqueNutrition({ fin, cibleKcal, cibleProteines }: { fin: string; cibleKcal: number | null; cibleProteines: number | null }) {
  const { debut, jours, chargement } = useNutritionPeriode(fin, 7)
  if (chargement) return null

  const exemple = !jours.some((j) => j.kcal_conso !== null)
  const parDate = new Map(jours.map((j) => [j.date, j]))
  const points: PointGraphique[] = []
  for (let d = debut; d <= fin; d = ajouterJours(d, 1)) {
    const j = exemple ? jourExemple(d) : parDate.get(d)
    const date = depuisISO(d)
    points.push({
      libelle: date.toLocaleDateString('fr-FR', { weekday: 'short' }),
      titre: date.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }),
      kcal: j?.kcal_conso ?? null,
      proteines: j?.proteines ?? null,
    })
  }
  const kcalMoy = moyenne(points.map((p) => p.kcal as number | null))
  const protMoy = moyenne(points.map((p) => p.proteines as number | null))

  return (
    <Card titre="7 derniers jours" icone={ChartColumn} accent="var(--orange)">
      {exemple && <span className="pastille pastille-exemple">Exemple</span>}
      <p className="chiffre">
        {kcalMoy === null ? '—' : entier(kcalMoy)}
        <small> kcal / jour</small>
      </p>
      <Graphique
        type="barres"
        points={points}
        series={[{ cle: 'kcal', nom: 'Calories', couleur: 'var(--g-orange)' }]}
        format={(v) => `${entier(v)} kcal`}
        formatAxe={entier}
        reference={cibleKcal ? { valeur: cibleKcal, libelle: `objectif ${entier(cibleKcal)}` } : undefined}
        description={`Calories consommées sur 7 jours, moyenne ${kcalMoy === null ? 'inconnue' : entier(kcalMoy)} kcal`}
        hauteur={150}
      />
      <p className="chiffre-moyen" style={{ marginTop: 12 }}>
        {protMoy === null ? '—' : entier(protMoy)}
        <small className="aide-inline"> g de protéines / jour</small>
      </p>
      <Graphique
        type="barres"
        points={points}
        series={[{ cle: 'proteines', nom: 'Protéines', couleur: 'var(--g-orange)' }]}
        format={(v) => `${entier(v)} g`}
        formatAxe={entier}
        reference={cibleProteines ? { valeur: cibleProteines, libelle: `objectif ${entier(cibleProteines)} g` } : undefined}
        description={`Protéines sur 7 jours, moyenne ${protMoy === null ? 'inconnue' : entier(protMoy)} g`}
        hauteur={130}
      />
    </Card>
  )
}
