import type { CSSProperties } from 'react'
import { NavLink } from 'react-router-dom'
import { ONGLETS } from '../lib/onglets'

/** Barre d'onglets fixée en bas, au-dessus de la barre d'accueil de l'iPhone. */
export function TabBar() {
  return (
    <nav className="onglets" aria-label="Navigation principale">
      <div className="onglets-liste">
        {ONGLETS.map(({ chemin, libelle, icone: Icone, accent }) => (
          <NavLink
            key={chemin}
            to={chemin}
            end={chemin === '/'}
            className="onglet"
            style={{ '--accent': accent } as CSSProperties}
          >
            {({ isActive }) => (
              <>
                <Icone size={24} strokeWidth={isActive ? 2.4 : 1.8} aria-hidden />
                <span>{libelle}</span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}
