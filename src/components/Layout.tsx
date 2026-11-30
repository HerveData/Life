import { motion } from 'framer-motion'
import { useLocation, useOutlet } from 'react-router-dom'
import { TabBar } from './TabBar'

/**
 * Cadre commun à tous les onglets : la page courante + la barre du bas.
 * Chaque changement d'onglet rejoue un fondu court (250 ms). MotionConfig
 * (dans main.tsx) le désactive si « Réduire les animations » est actif.
 */
export function Layout() {
  const location = useLocation()
  const page = useOutlet()

  return (
    <>
      <motion.main
        key={location.pathname}
        className="page"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, ease: 'easeOut' }}
      >
        {page}
      </motion.main>
      <TabBar />
    </>
  )
}
