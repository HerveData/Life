import { Bientot } from '../../components/Bientot'
import { PageHeader } from '../../components/PageHeader'

export function Travail() {
  return (
    <>
      <PageHeader titre="Travail" />
      <Bientot
        lot={6}
        accent="var(--violet)"
        contenu={[
          'Tâches avec priorité, échéance et catégorie',
          'Contrôles et rendus à venir, compte à rebours',
          'Temps de travail par matière (optionnel)',
        ]}
      />
    </>
  )
}
