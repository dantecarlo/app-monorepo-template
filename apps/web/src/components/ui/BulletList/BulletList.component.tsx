import type { JSX } from 'react'

import { bulletListVariants } from '@/components/ui/BulletList/BulletList.style'
import type { IBulletListProps } from '@/components/ui/BulletList/BulletList.type'

export const BulletList = ({ items }: IBulletListProps): JSX.Element => {
  const { item: itemClass, root } = bulletListVariants()

  return (
    <ul className={root()}>
      {items.map((item) => (
        <li className={itemClass()} key={item}>
          {item}
        </li>
      ))}
    </ul>
  )
}
