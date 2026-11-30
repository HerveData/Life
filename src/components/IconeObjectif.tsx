import { createElement } from 'react'
import type { LucideProps } from 'lucide-react'
import { iconeObjectif } from '../lib/icones'

/** Icône Lucide d'un objectif, à partir du nom stocké en base. */
export function IconeObjectif({ nom, ...props }: LucideProps & { nom: string }) {
  return createElement(iconeObjectif(nom), props)
}
