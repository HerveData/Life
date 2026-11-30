import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Flame, HeartPulse, Minus, Plus } from 'lucide-react'
import { Checkbox } from '../../components/Checkbox'
import { IconeObjectif } from '../../components/IconeObjectif'
import { arrondir, formatNombre, pasIncrement } from '../../lib/objectifs'
import type { Objectif, SuiviObjectif } from '../../types/db'

interface LigneObjectifProps {
  objectif: Objectif
  suivi: SuiviObjectif | undefined
  serie: number
  /** Texte de la chose notable (objectif de type « texte »). */
  choseNotable?: string | null
  onBasculer: () => void
  onValeur: (valeur: number) => void
  onChoseNotable: (texte: string) => void
}

/** Une ligne de la checklist : case, valeur chiffrée ou texte. */
export function LigneObjectif({
  objectif: o,
  suivi,
  serie,
  choseNotable,
  onBasculer,
  onValeur,
  onChoseNotable,
}: LigneObjectifProps) {
  const [ouvert, setOuvert] = useState(false)
  const fait = suivi?.fait ?? false
  const valeur = suivi?.valeur ?? 0
  const cible = suivi?.cible_du_jour ?? o.cible

  const detail =
    o.type === 'valeur'
      ? `${formatNombre(valeur)} / ${formatNombre(cible)}${o.unite ? ` ${o.unite}` : ''}`
      : o.type === 'texte'
        ? null
        : fait
          ? 'Fait'
          : 'À faire'

  return (
    <li className="ligne-objectif">
      <div className="ligne-haut">
        <Checkbox
          fait={fait}
          progression={o.type === 'valeur' ? valeur / cible : 0}
          libelle={o.nom}
          onBasculer={o.type === 'texte' ? undefined : onBasculer}
        />
        <button
          type="button"
          className="ligne-corps"
          onClick={() => (o.type === 'valeur' ? setOuvert(!ouvert) : o.type === 'case' ? onBasculer() : undefined)}
          aria-expanded={o.type === 'valeur' ? ouvert : undefined}
          tabIndex={o.type === 'texte' ? -1 : 0}
        >
          <span className="ligne-nom">
            <IconeObjectif nom={o.icone} size={17} aria-hidden className="ligne-icone" />
            {o.nom}
          </span>
          {detail && <span className="ligne-detail">{detail}</span>}
        </button>
        {suivi?.auto && (
          <span className="badge-sante" title="Valeur importée depuis Santé">
            <HeartPulse size={14} aria-hidden />
            <span className="sr-only">Importé depuis Santé</span>
          </span>
        )}
        {serie >= 2 && (
          <span className="serie" title={`Série de ${serie} jours`}>
            <Flame size={14} aria-hidden />
            {serie}
          </span>
        )}
      </div>

      {o.type === 'valeur' && (
        <AnimatePresence initial={false}>
          {ouvert && (
            <motion.div
              className="editeur-valeur"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              {/* key : le champ repart de la valeur enregistrée à chaque changement */}
              <EditeurValeur key={valeur} valeur={valeur} cible={cible} unite={o.unite} onValeur={onValeur} />
            </motion.div>
          )}
        </AnimatePresence>
      )}

      {o.type === 'texte' && <ChampChoseNotable texte={choseNotable ?? ''} onEnregistrer={onChoseNotable} />}
    </li>
  )
}

function EditeurValeur({
  valeur,
  cible,
  unite,
  onValeur,
}: {
  valeur: number
  cible: number
  unite: string | null
  onValeur: (v: number) => void
}) {
  const pas = pasIncrement(cible)
  const [saisie, setSaisie] = useState(formatNombre(valeur))

  const valider = () => {
    const n = Number(saisie.replace(/\s/g, '').replace(',', '.'))
    if (Number.isFinite(n) && n >= 0 && n !== valeur) onValeur(arrondir(n))
    else setSaisie(formatNombre(valeur))
  }

  return (
    <div className="editeur-ligne">
      <button
        type="button"
        className="bouton-rond"
        aria-label={`Retirer ${formatNombre(pas)}`}
        onClick={() => onValeur(Math.max(0, arrondir(valeur - pas)))}
      >
        <Minus size={20} />
      </button>
      <label className="editeur-saisie">
        <input
          className="champ champ-nombre"
          inputMode="decimal"
          value={saisie}
          onChange={(e) => setSaisie(e.target.value)}
          onBlur={valider}
          onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
          aria-label="Valeur"
        />
        {unite && <span>{unite}</span>}
      </label>
      <button
        type="button"
        className="bouton-rond"
        aria-label={`Ajouter ${formatNombre(pas)}`}
        onClick={() => onValeur(arrondir(valeur + pas))}
      >
        <Plus size={20} />
      </button>
    </div>
  )
}

/** Zone de texte enregistrée automatiquement (700 ms après la frappe, ou en quittant le champ). */
function ChampChoseNotable({ texte, onEnregistrer }: { texte: string; onEnregistrer: (t: string) => void }) {
  const [brouillon, setBrouillon] = useState(texte)
  const enregistre = useRef(texte)
  const minuteur = useRef<number | undefined>(undefined)

  // Texte rechargé depuis la base (autre appareil). On ignore l'écho de notre
  // propre enregistrement, pour ne pas effacer ce qui est en cours de frappe.
  useEffect(() => {
    if (texte.trim() === enregistre.current.trim()) return
    setBrouillon(texte)
    enregistre.current = texte
  }, [texte])

  const enregistrer = (t: string) => {
    window.clearTimeout(minuteur.current)
    if (t.trim() === enregistre.current.trim()) return
    enregistre.current = t
    onEnregistrer(t)
  }

  useEffect(() => () => window.clearTimeout(minuteur.current), [])

  return (
    <textarea
      className="champ champ-texte"
      placeholder="Qu’est-ce qui a marqué ta journée ?"
      rows={2}
      value={brouillon}
      onChange={(e) => {
        const t = e.target.value
        setBrouillon(t)
        window.clearTimeout(minuteur.current)
        minuteur.current = window.setTimeout(() => enregistrer(t), 700)
      }}
      onBlur={() => enregistrer(brouillon)}
    />
  )
}
