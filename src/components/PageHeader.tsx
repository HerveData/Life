import type { ReactNode } from 'react'
import { ChevronLeft } from 'lucide-react'
import { Link } from 'react-router-dom'

interface PageHeaderProps {
  titre: string
  /** Petite ligne au-dessus du titre (ex. la date). */
  surTitre?: string
  /** Boutons à droite du titre. */
  actions?: ReactNode
  /** Lien « retour » affiché au-dessus du titre. */
  retour?: { vers: string; libelle: string }
}

/** Grand titre de page, façon iOS. */
export function PageHeader({ titre, surTitre, actions, retour }: PageHeaderProps) {
  return (
    <header className="entete">
      {retour && (
        <Link className="lien-retour" to={retour.vers}>
          <ChevronLeft size={22} aria-hidden />
          {retour.libelle}
        </Link>
      )}
      <div className="entete-ligne">
        <div>
          {surTitre && <p className="entete-sur">{surTitre}</p>}
          <h1 className="entete-titre">{titre}</h1>
        </div>
        {actions && <div className="entete-actions">{actions}</div>}
      </div>
    </header>
  )
}
