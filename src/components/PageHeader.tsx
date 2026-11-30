interface PageHeaderProps {
  titre: string
  /** Petite ligne au-dessus du titre (ex. la date). */
  surTitre?: string
}

/** Grand titre de page, façon iOS. */
export function PageHeader({ titre, surTitre }: PageHeaderProps) {
  return (
    <header className="entete">
      {surTitre && <p className="entete-sur">{surTitre}</p>}
      <h1 className="entete-titre">{titre}</h1>
    </header>
  )
}
