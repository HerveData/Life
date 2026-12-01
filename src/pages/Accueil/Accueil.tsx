import { useState, type CSSProperties } from 'react'
import { BriefcaseBusiness, ChartColumn, ChevronRight, CircleCheck, Flame, HeartPulse, ListChecks, LogOut, UserRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Card } from '../../components/Card'
import { PageHeader } from '../../components/PageHeader'
import { ProgressRing } from '../../components/ProgressRing'
import { useAuth } from '../../hooks/useAuth'
import { useAujourdhui } from '../../hooks/useAujourdhui'
import { useJournee } from '../../hooks/useJournee'
import { useDerniereSante } from '../../hooks/useSante'
import { useTaches } from '../../hooks/useTaches'
import { compteARebours, estUrgente, libelleEcheance, libelleNature, trierTaches } from '../../lib/travail'
import { dateLongue, libelleJour, salutation } from '../../lib/dates'
import { IconeObjectif } from '../../components/IconeObjectif'
import { formatNombre, serieActuelle } from '../../lib/objectifs'
import { dureeSommeil } from '../../lib/sante'

/** Prochain contrôle ou rendu, et tâches urgentes. */
function ResumeTravail({ auj }: { auj: string }) {
  const { taches, tableManquante } = useTaches()
  if (tableManquante || !taches) return null

  const prochain = taches
    .filter((t) => t.nature !== 'tache' && !t.faite && t.echeance && t.echeance >= auj)
    .sort((a, b) => a.echeance!.localeCompare(b.echeance!))[0]
  const urgentes = trierTaches(
    taches.filter((t) => t.nature === 'tache' && estUrgente(t, auj)),
    auj,
  )

  return (
    <Link to="/travail" className="carte carte-lien" style={{ '--accent': 'var(--violet)' } as CSSProperties}>
      <h2 className="carte-titre">
        <BriefcaseBusiness size={18} aria-hidden /> Travail
        <ChevronRight size={18} aria-hidden className="carte-lien-chevron" />
      </h2>
      {prochain ? (
        <div className="prochain-controle">
          <span className="rebours">{compteARebours(prochain.echeance!, auj)}</span>
          <span>
            <span className="ligne-nom">{prochain.titre}</span>
            <span className="ligne-detail">
              {' '}
              · {libelleNature(prochain.nature)} {libelleEcheance(prochain.echeance!, auj).toLowerCase()}
            </span>
          </span>
        </div>
      ) : (
        <p className="carte-texte">Aucun contrôle ni rendu à venir.</p>
      )}
      {urgentes.length > 0 ? (
        <ul className="puces">
          {urgentes.slice(0, 3).map((t) => (
            <li key={t.id}>{t.titre}</li>
          ))}
          {urgentes.length > 3 && <li>+{urgentes.length - 3}</li>}
        </ul>
      ) : (
        <p className="carte-texte">Pas de tâche urgente.</p>
      )}
    </Link>
  )
}

/** Sommeil, pas et calories de la dernière journée importée. */
function ResumeSante({ auj }: { auj: string }) {
  const { sante, chargement } = useDerniereSante(auj)
  const style = { '--accent': 'var(--bleu)' } as CSSProperties

  return (
    <Link to="/sante" className="carte carte-lien" style={style}>
      <h2 className="carte-titre">
        <HeartPulse size={18} aria-hidden /> Santé
        {sante && sante.date !== auj && <span className="carte-titre-note">{libelleJour(sante.date, auj)}</span>}
        <ChevronRight size={18} aria-hidden className="carte-lien-chevron" />
      </h2>
      {chargement ? (
        <p className="carte-texte">Chargement…</p>
      ) : !sante ? (
        <p className="carte-texte">Pas encore de données importées.</p>
      ) : (
        <div className="trois-chiffres">
          <div>
            <p className="chiffre-moyen">{sante.sommeil_min === null ? '—' : dureeSommeil(sante.sommeil_min)}</p>
            <p className="carte-texte">Sommeil</p>
          </div>
          <div>
            <p className="chiffre-moyen">{sante.pas === null ? '—' : formatNombre(sante.pas)}</p>
            <p className="carte-texte">Pas</p>
          </div>
          <div>
            <p className="chiffre-moyen">{sante.kcal_actives === null ? '—' : formatNombre(Math.round(sante.kcal_actives))}</p>
            <p className="carte-texte">kcal actives</p>
          </div>
        </div>
      )}
    </Link>
  )
}

export function Accueil() {
  const { session, seDeconnecter } = useAuth()
  const [enCours, setEnCours] = useState(false)
  const auj = useAujourdhui()
  const j = useJournee(auj)

  const restants = j.duJour.filter((o) => !j.suivis.get(o.id)?.fait)
  const series = j.faits
    ? j.objectifs
        .filter((o) => o.actif)
        .map((o) => ({ o, n: serieActuelle(o, j.faits!.get(o.id) ?? new Set(), auj) }))
        .filter((s) => s.n >= 2)
        .sort((a, b) => b.n - a.n)
        .slice(0, 3)
    : []

  const deconnexion = async () => {
    setEnCours(true)
    await seDeconnecter()
  }

  return (
    <>
      <PageHeader surTitre={dateLongue()} titre={salutation()} />

      {/* Toute la carte mène à Ma journée : cocher un objectif = 2 touches */}
      <Link to="/journee" className="carte carte-lien" style={{ '--accent': 'var(--vert)' } as CSSProperties}>
        <h2 className="carte-titre">
          <ListChecks size={18} aria-hidden /> Ma journée
          <ChevronRight size={18} aria-hidden className="carte-lien-chevron" />
        </h2>
        {j.chargement ? (
          <p className="carte-texte">Chargement…</p>
        ) : (
          <div className="progression-jour">
            <ProgressRing valeur={j.total ? j.nbFaits / j.total : 0} taille={80}>
              <span className="progression-chiffre">
                {j.nbFaits}/{j.total}
              </span>
            </ProgressRing>
            <div className="restants">
              {restants.length === 0 ? (
                <p className="progression-titre">{j.total ? 'Journée réussie !' : 'Aucun objectif prévu'}</p>
              ) : (
                <>
                  <p className="carte-texte">Reste à faire</p>
                  <ul className="puces">
                    {restants.slice(0, 4).map((o) => {
                      return (
                        <li key={o.id}>
                          <IconeObjectif nom={o.icone} size={14} aria-hidden /> {o.nom}
                        </li>
                      )
                    })}
                    {restants.length > 4 && <li>+{restants.length - 4}</li>}
                  </ul>
                </>
              )}
            </div>
          </div>
        )}
      </Link>

      <ResumeSante auj={auj} />

      <ResumeTravail auj={auj} />

      <Card titre="Séries en cours" icone={Flame} accent="var(--orange)">
        {series.length === 0 ? (
          <p className="carte-texte">Aucune série pour l’instant : coche tes objectifs plusieurs jours d’affilée.</p>
        ) : (
          <ul className="liste-series">
            {series.map(({ o, n }) => (
              <li key={o.id}>
                <span>{o.nom}</span>
                <span className="serie-chiffre">
                  {n} <small>jours</small>
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Link to="/stats" className="carte carte-lien" style={{ '--accent': 'var(--or)' } as CSSProperties}>
        <h2 className="carte-titre">
          <ChartColumn size={18} aria-hidden /> Statistiques
          <ChevronRight size={18} aria-hidden className="carte-lien-chevron" />
        </h2>
        <p className="carte-texte">Objectifs, pas, sommeil, calories, poids et humeur sur 7 j, 30 j, 6 mois ou 1 an.</p>
      </Link>

      <Card titre="Compte" icone={UserRound} accent="var(--or)">
        <p className="carte-texte" style={{ marginBottom: 12 }}>
          {session?.user.email}
        </p>
        <p style={{ margin: '0 0 16px' }}>
          <span className="pastille" style={{ '--accent': 'var(--vert)' } as CSSProperties}>
            <CircleCheck size={14} aria-hidden /> Connecté à Supabase
          </span>
        </p>
        <button className="bouton bouton-secondaire" onClick={deconnexion} disabled={enCours}>
          <LogOut size={18} aria-hidden /> Se déconnecter
        </button>
      </Card>
    </>
  )
}
