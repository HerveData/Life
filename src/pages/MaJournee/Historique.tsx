import { useEffect, useState } from 'react'
import { Check, ChevronRight, Search, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Card } from '../../components/Card'
import { PageHeader } from '../../components/PageHeader'
import { useAujourdhui } from '../../hooks/useAujourdhui'
import { useHistorique } from '../../hooks/useHistorique'
import { ajouterJours, dateCourte, dateLongue, jourSemaine } from '../../lib/dates'
import { formatNombre } from '../../lib/objectifs'
import { messageErreur } from '../../lib/requetes'
import { supabase } from '../../lib/supabase'
import { Heatmap } from './Heatmap'

const SEMAINES = 26 // environ 6 mois
const HUMEURS = ['😣', '🙁', '😐', '🙂', '😄']

export function Historique() {
  const auj = useAujourdhui()
  const lundi = ajouterJours(auj, 1 - jourSemaine(auj))
  const debut = ajouterJours(lundi, -7 * (SEMAINES - 1))
  const { jours, chargement, erreur } = useHistorique(debut, auj)
  const [selection, setSelection] = useState(auj)
  const jour = jours.get(selection)

  return (
    <>
      <PageHeader titre="Historique" retour={{ vers: '/journee', libelle: 'Ma journée' }} />

      <Card titre="6 derniers mois" accent="var(--vert)">
        {erreur ? (
          <p className="erreur">{erreur}</p>
        ) : chargement ? (
          <p className="carte-texte">Chargement…</p>
        ) : (
          <Heatmap debut={debut} fin={auj} jours={jours} selection={selection} onSelection={setSelection} />
        )}
      </Card>

      {jour && (
        <Card titre={dateLongue(selection)} accent="var(--vert)">
          {jour.taux === null ? (
            <p className="carte-texte">Pas de données ce jour-là.</p>
          ) : (
            <>
              <p className="chiffre">{Math.round(jour.taux * 100)} %</p>
              <ul className="liste-bilan">
                {jour.objectifs.map((o) => {
                  const s = jour.suivis.get(o.id)
                  return (
                    <li key={o.id} className={s?.fait ? 'fait' : ''}>
                      {s?.fait ? <Check size={16} aria-label="Fait" /> : <X size={16} aria-label="Pas fait" />}
                      <span>{o.nom}</span>
                      {o.type === 'valeur' && (
                        <span className="liste-bilan-valeur">
                          {formatNombre(s?.valeur ?? 0)} / {formatNombre(s?.cible_du_jour ?? o.cible)}
                        </span>
                      )}
                    </li>
                  )
                })}
              </ul>
            </>
          )}
          {jour.journal?.chose_notable && <blockquote className="citation">{jour.journal.chose_notable}</blockquote>}
          {jour.journal && (jour.journal.humeur || jour.journal.energie) && (
            <p className="carte-texte">
              {jour.journal.humeur && `Humeur ${HUMEURS[jour.journal.humeur - 1]}`}
              {jour.journal.humeur && jour.journal.energie && ' · '}
              {jour.journal.energie && `Énergie ${jour.journal.energie}/5`}
            </p>
          )}
          <Link className="lien-carte" to={selection === auj ? '/journee' : `/journee?date=${selection}`}>
            Ouvrir ce jour <ChevronRight size={18} aria-hidden />
          </Link>
        </Card>
      )}

      <RechercheChosesNotables />
    </>
  )
}

/** Échappe les caractères spéciaux de LIKE (% _ \). */
const echapperLike = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`)
const echapperRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

function RechercheChosesNotables() {
  const [terme, setTerme] = useState('')
  const [resultats, setResultats] = useState<{ date: string; chose_notable: string }[] | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)

  const actif = terme.trim().length >= 2
  const affiches = actif ? resultats : null

  useEffect(() => {
    const mot = terme.trim()
    if (mot.length < 2) return
    let annule = false
    const minuteur = window.setTimeout(async () => {
      const { data, error } = await supabase
        .from('journal')
        .select('date, chose_notable')
        .ilike('chose_notable', `%${echapperLike(mot)}%`)
        .order('date', { ascending: false })
        .limit(50)
      if (annule) return
      if (error) setErreur(messageErreur(error))
      else {
        setErreur(null)
        setResultats(data as { date: string; chose_notable: string }[])
      }
    }, 300)
    return () => {
      annule = true
      window.clearTimeout(minuteur)
    }
  }, [terme])

  const surligner = (texte: string) => {
    const mot = terme.trim()
    const morceaux = texte.split(new RegExp(`(${echapperRegex(mot)})`, 'gi'))
    return morceaux.map((m, i) => (m.toLowerCase() === mot.toLowerCase() ? <mark key={i}>{m}</mark> : m))
  }

  return (
    <Card titre="Choses notables" icone={Search} accent="var(--vert)">
      <input
        className="champ champ-recherche"
        type="search"
        placeholder="Rechercher un mot…"
        value={terme}
        onChange={(e) => setTerme(e.target.value)}
        enterKeyHint="search"
      />
      {erreur && <p className="erreur">{erreur}</p>}
      {affiches && affiches.length === 0 && <p className="carte-texte">Aucun résultat.</p>}
      {affiches && affiches.length > 0 && (
        <ul className="resultats">
          {affiches.map((r) => (
            <li key={r.date}>
              <Link to={`/journee?date=${r.date}`}>
                <span className="resultat-date">{dateCourte(r.date)}</span>
                <span>{surligner(r.chose_notable)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
