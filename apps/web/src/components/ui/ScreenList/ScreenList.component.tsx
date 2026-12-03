'use client'

import type { JSX } from 'react'

import { AsyncBoundary } from '@/components/ui/AsyncBoundary/AsyncBoundary.component'
import { screenListVariants } from '@/components/ui/ScreenList/ScreenList.style'
import type { IScreenListProps } from '@/components/ui/ScreenList/ScreenList.type'

// A list of a screen: its header stays, and its items render while the data
// is ready or refreshing; any other data state renders under the header in
// their place.
export const ScreenList = <TItem,>({
  header,
  items,
  keyOf,
  renderItem,
  state
}: IScreenListProps<TItem>): JSX.Element => {
  const { items: itemsClass, root } = screenListVariants()

  return (
    <div className={root()}>
      {header}
      <AsyncBoundary state={state}>
        <ul className={itemsClass()}>
          {items.map((item) => (
            <li key={keyOf(item)}>{renderItem(item)}</li>
          ))}
        </ul>
      </AsyncBoundary>
    </div>
  )
}
