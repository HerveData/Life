import type { CSSProperties, ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'

interface CardProps {
  titre?: string
  icone?: LucideIcon
  /** Couleur d'accent du module, ex. 'var(--vert)'. */
  accent?: string
  children?: ReactNode
}

/** Une carte = une information. */
export function Card({ titre, icone: Icone, accent, children }: CardProps) {
  return (
    <section className="carte" style={accent ? ({ '--accent': accent } as CSSProperties) : undefined}>
      {titre && (
        <h2 className="carte-titre">
          {Icone && <Icone size={18} aria-hidden />}
          {titre}
        </h2>
      )}
      {children}
    </section>
  )
}
