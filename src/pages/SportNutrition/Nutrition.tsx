import { useState, type FormEvent } from 'react'
import { Salad, SlidersHorizontal } from 'lucide-react'
import { Card } from '../../components/Card'
import { Jauge } from '../../components/Jauge'
import { useObjectifsNutrition } from '../../hooks/useSport'
import type { ObjectifsNutrition, SanteJour } from '../../types/db'

const CHAMPS: { cle: keyof ObjectifsNutrition; libelle: string; unite: string }[] = [
  { cle: 'kcal', libelle: 'Calories', unite: 'kcal' },
  { cle: 'proteines', libelle: 'Protéines', unite: 'g' },
  { cle: 'glucides', libelle: 'Glucides', unite: 'g' },
  { cle: 'lipides', libelle: 'Lipides', unite: 'g' },
]

const SOURCE: Record<keyof ObjectifsNutrition, keyof SanteJour> = {
  kcal: 'kcal_conso',
  proteines: 'proteines',
  glucides: 'glucides',
  lipides: 'lipides',
}

/** Nutrition du jour (VirtualFood via Santé) avec une jauge par objectif. */
export function Nutrition({ sante }: { sante: SanteJour | null }) {
  const { cibles, tableManquante, erreur, enregistrer } = useObjectifsNutrition()
  const [edition, setEdition] = useState(false)
  const aucuneDonnee = !sante || CHAMPS.every((c) => sante[SOURCE[c.cle]] === null)

  return (
    <Card titre="Nutrition" icone={Salad} accent="var(--orange)">
      {!tableManquante && (
        <button
          type="button"
          className="bouton-icone petit bouton-coin"
          onClick={() => setEdition(!edition)}
          aria-label="Modifier les objectifs nutritionnels"
          aria-expanded={edition}
        >
          <SlidersHorizontal size={18} />
        </button>
      )}

      {edition && cibles ? (
        <FormulaireCibles
          cibles={cibles}
          erreur={erreur}
          onAnnuler={() => setEdition(false)}
          onEnregistrer={async (c) => {
            if (await enregistrer(c)) setEdition(false)
          }}
        />
      ) : (
        <>
          {aucuneDonnee && (
            <p className="carte-texte">Pas de données VirtualFood importées pour ce jour.</p>
          )}
          {!aucuneDonnee &&
            CHAMPS.map((c) => (
              <Jauge
                key={c.cle}
                libelle={c.libelle}
                valeur={sante![SOURCE[c.cle]] as number | null}
                cible={cibles?.[c.cle] ?? null}
                unite={c.unite}
              />
            ))}
          {tableManquante && (
            <p className="aide">Objectifs nutritionnels indisponibles : migration du lot 5 à exécuter (voir A_FAIRE.md).</p>
          )}
        </>
      )}
    </Card>
  )
}

function FormulaireCibles({
  cibles,
  erreur,
  onAnnuler,
  onEnregistrer,
}: {
  cibles: ObjectifsNutrition
  erreur: string | null
  onAnnuler: () => void
  onEnregistrer: (c: ObjectifsNutrition) => void
}) {
  const [textes, setTextes] = useState(() =>
    Object.fromEntries(CHAMPS.map((c) => [c.cle, cibles[c.cle] === null ? '' : String(cibles[c.cle])])),
  )
  const [invalide, setInvalide] = useState(false)

  const valider = (e: FormEvent) => {
    e.preventDefault()
    const valeurs = Object.fromEntries(
      CHAMPS.map((c) => {
        const t = textes[c.cle].replace(/\s/g, '').replace(',', '.')
        return [c.cle, t ? Number(t) : null]
      }),
    ) as unknown as ObjectifsNutrition
    if (Object.values(valeurs).some((v) => v !== null && (!Number.isFinite(v) || v <= 0))) return setInvalide(true)
    onEnregistrer(valeurs)
  }

  return (
    <form className="formulaire-cibles" onSubmit={valider}>
      <p className="carte-texte">Objectifs quotidiens (laisser vide pour ne pas suivre).</p>
      <div className="cible">
        {CHAMPS.map((c) => (
          <label key={c.cle}>
            <span className="aide">
              {c.libelle} ({c.unite})
            </span>
            <input
              className="champ champ-plein"
              inputMode="decimal"
              value={textes[c.cle]}
              onChange={(e) => setTextes({ ...textes, [c.cle]: e.target.value })}
            />
          </label>
        ))}
      </div>
      {(invalide || erreur) && (
        <p className="erreur" role="alert">
          {erreur ?? 'Les objectifs doivent être des nombres positifs.'}
        </p>
      )}
      <div className="boutons-ligne">
        <button type="button" className="bouton bouton-neutre" onClick={onAnnuler}>
          Annuler
        </button>
        <button type="submit" className="bouton">
          Enregistrer
        </button>
      </div>
    </form>
  )
}
