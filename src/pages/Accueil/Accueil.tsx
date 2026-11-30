import { useState, type CSSProperties } from 'react'
import { ChevronRight, CircleCheck, Flame, ListChecks, LogOut, UserRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Card } from '../../components/Card'
import { PageHeader } from '../../components/PageHeader'
import { ProgressRing } from '../../components/ProgressRing'
import { useAuth } from '../../hooks/useAuth'
import { useAujourdhui } from '../../hooks/useAujourdhui'
import { useJournee } from '../../hooks/useJournee'
import { dateLongue, salutation } from '../../lib/dates'
import { IconeObjectif } from '../../components/IconeObjectif'
import { serieActuelle } from '../../lib/objectifs'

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
