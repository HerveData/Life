import { Sparkles } from 'lucide-react'
import { Card } from './Card'

interface BientotProps {
  lot: number
  accent: string
  contenu: string[]
}

/** Carte provisoire pour un onglet qui sera construit dans un lot suivant. */
export function Bientot({ lot, accent, contenu }: BientotProps) {
  return (
    <Card titre={`Arrive au lot ${lot}`} icone={Sparkles} accent={accent}>
      <ul className="carte-texte" style={{ paddingLeft: 20, margin: 0 }}>
        {contenu.map((ligne) => (
          <li key={ligne}>{ligne}</li>
        ))}
      </ul>
    </Card>
  )
}
