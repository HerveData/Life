import { Bientot } from '../../components/Bientot'
import { PageHeader } from '../../components/PageHeader'
import { dateLongue } from '../../lib/dates'

export function MaJournee() {
  return (
    <>
      <PageHeader surTitre={dateLongue()} titre="Ma journée" />
      <Bientot
        lot={2}
        accent="var(--vert)"
        contenu={[
          'Objectifs du jour : cases et valeurs chiffrées',
          'Chose notable, humeur et énergie',
          'Séries, historique et heatmap',
          'Gestion des objectifs depuis l’app',
        ]}
      />
    </>
  )
}
