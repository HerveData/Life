import { Bientot } from '../../components/Bientot'
import { PageHeader } from '../../components/PageHeader'

export function SportNutrition() {
  return (
    <>
      <PageHeader titre="Sport & Nutrition" />
      <Bientot
        lot={5}
        accent="var(--orange)"
        contenu={[
          'Entraînements importés de Santé',
          'Journal de musculation et progression',
          'Nutrition du jour (VirtualFood) avec jauges',
        ]}
      />
    </>
  )
}
