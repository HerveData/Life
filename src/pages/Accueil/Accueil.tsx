import { useState, type CSSProperties } from 'react'
import { CircleCheck, LogOut, UserRound } from 'lucide-react'
import { Card } from '../../components/Card'
import { PageHeader } from '../../components/PageHeader'
import { Bientot } from '../../components/Bientot'
import { useAuth } from '../../hooks/useAuth'
import { dateLongue, salutation } from '../../lib/dates'

export function Accueil() {
  const { session, seDeconnecter } = useAuth()
  const [enCours, setEnCours] = useState(false)

  const deconnexion = async () => {
    setEnCours(true)
    await seDeconnecter()
  }

  return (
    <>
      <PageHeader surTitre={dateLongue()} titre={salutation()} />

      <Bientot
        lot={2}
        accent="var(--vert)"
        contenu={['Checklist du jour et progression', 'Chose notable, humeur, énergie', 'Séries en cours']}
      />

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
