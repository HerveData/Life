import { ArrowDown, ArrowUp, ChevronRight, Plus, RotateCcw } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Card } from '../../components/Card'
import { PageHeader } from '../../components/PageHeader'
import { useAujourdhui } from '../../hooks/useAujourdhui'
import { useFaits } from '../../hooks/useFaits'
import { useObjectifs } from '../../hooks/useObjectifs'
import { dateCourte, dateLocaleDe, libelleJours } from '../../lib/dates'
import { IconeObjectif } from '../../components/IconeObjectif'
import { formatNombre, meilleureSerie, serieActuelle, tauxReussite } from '../../lib/objectifs'
import type { Objectif } from '../../types/db'

/** Description courte : « 50 pompes · tous les jours » */
function resumeObjectif(o: Objectif): string {
  const cible =
    o.type === 'valeur'
      ? `${formatNombre(o.cible)}${o.unite ? ` ${o.unite}` : ''}`
      : o.type === 'texte'
        ? 'Texte libre'
        : 'Case à cocher'
  return `${cible} · ${libelleJours(o.jours)}`
}

export function GestionObjectifs() {
  const auj = useAujourdhui()
  const { objectifs, actifs, retires, erreur, deplacer, reactiver } = useObjectifs()
  const { faits } = useFaits()

  const stats = (o: Objectif) => {
    if (!faits) return null
    const f = faits.get(o.id) ?? new Set<string>()
    const taux = tauxReussite(o, f, auj)
    return {
      actuelle: serieActuelle(o, f, auj),
      meilleure: meilleureSerie(o, f, auj),
      taux: taux === null ? '—' : `${Math.round(taux * 100)} %`,
    }
  }

  return (
    <>
      <PageHeader titre="Objectifs" retour={{ vers: '/journee', libelle: 'Ma journée' }} />

      {erreur && (
        <Card>
          <p className="erreur" role="alert">
            {erreur}
          </p>
        </Card>
      )}

      {!objectifs ? (
        <Card>
          <p className="carte-texte">Chargement…</p>
        </Card>
      ) : (
        <>
          <Card titre="Actifs" accent="var(--vert)">
            {actifs.length === 0 && <p className="carte-texte">Aucun objectif actif.</p>}
            <ul className="liste-gestion">
              {actifs.map((o, i) => {
                const s = stats(o)
                return (
                  <li key={o.id}>
                    <Link className="gestion-lien" to={`/journee/objectifs/${o.id}`}>
                      <IconeObjectif nom={o.icone} size={20} aria-hidden className="ligne-icone" />
                      <span className="gestion-texte">
                        <span className="ligne-nom">{o.nom}</span>
                        <span className="ligne-detail">{resumeObjectif(o)}</span>
                        {s && (
                          <span className="gestion-stats">
                            Série {s.actuelle} j · Record {s.meilleure} j · 30 j : {s.taux}
                          </span>
                        )}
                      </span>
                      <ChevronRight size={18} aria-hidden className="gestion-chevron" />
                    </Link>
                    <span className="gestion-ordre">
                      <button
                        type="button"
                        className="bouton-icone petit"
                        disabled={i === 0}
                        onClick={() => deplacer(o, -1)}
                        aria-label={`Monter ${o.nom}`}
                      >
                        <ArrowUp size={18} />
                      </button>
                      <button
                        type="button"
                        className="bouton-icone petit"
                        disabled={i === actifs.length - 1}
                        onClick={() => deplacer(o, 1)}
                        aria-label={`Descendre ${o.nom}`}
                      >
                        <ArrowDown size={18} />
                      </button>
                    </span>
                  </li>
                )
              })}
            </ul>
          </Card>

          <Link className="bouton" to="/journee/objectifs/nouveau">
            <Plus size={20} aria-hidden /> Ajouter un objectif
          </Link>

          {retires.length > 0 && (
            <Card titre="Retirés">
              <p className="carte-texte" style={{ marginBottom: 8 }}>
                Leur historique est conservé.
              </p>
              <ul className="liste-gestion">
                {retires.map((o) => {
                  return (
                    <li key={o.id}>
                      <span className="gestion-lien">
                        <IconeObjectif nom={o.icone} size={20} aria-hidden className="ligne-icone" />
                        <span className="gestion-texte">
                          <span className="ligne-nom">{o.nom}</span>
                          <span className="ligne-detail">
                            Retiré le {o.retire_le ? dateCourte(dateLocaleDe(o.retire_le)) : '—'}
                          </span>
                        </span>
                      </span>
                      <button type="button" className="bouton-texte" onClick={() => reactiver(o)}>
                        <RotateCcw size={16} aria-hidden /> Réactiver
                      </button>
                    </li>
                  )
                })}
              </ul>
            </Card>
          )}
        </>
      )}
    </>
  )
}
