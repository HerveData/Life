import { Bientot } from '../../components/Bientot'
import { PageHeader } from '../../components/PageHeader'

export function Sante() {
  return (
    <>
      <PageHeader titre="Santé" />
      <Bientot
        lot={3}
        accent="var(--bleu)"
        contenu={[
          'Import automatique chaque soir (raccourci iOS)',
          'Sommeil, coucher et lever',
          'Fréquence cardiaque au repos et VFC',
          'Poids et sa courbe',
        ]}
      />
    </>
  )
}
