import type { JSX } from 'react'

import {
  LIST_ROW_BODY,
  LIST_ROW_SLOT,
  LIST_ROW_SUBTITLE,
  LIST_ROW_TITLE,
  listRowInteractiveVariants,
  listRowVariants
} from '@/components/ui/ListRow/ListRow.style'
import type { IListRowProps } from '@/components/ui/ListRow/ListRow.type'

/** Generic list item with optional leading/trailing slots and divider. */
export const ListRow = ({
  leading,
  onClick,
  subtitle,
  title,
  trailing
}: IListRowProps): JSX.Element => {
  const inner = (
    <>
      {leading !== undefined && (
        <div className={LIST_ROW_SLOT}>{leading}</div>
      )}
      <div className={LIST_ROW_BODY}>
        <p className={LIST_ROW_TITLE}>{title}</p>
        {subtitle !== undefined && (
          <p className={LIST_ROW_SUBTITLE}>{subtitle}</p>
        )}
      </div>
      {trailing !== undefined && (
        <div className={LIST_ROW_SLOT}>{trailing}</div>
      )}
    </>
  )

  if (onClick !== undefined) {
    return (
      <button
        className={listRowVariants({
          class: listRowInteractiveVariants()
        })}
        onClick={onClick}
        type="button"
      >
        {inner}
      </button>
    )
  }

  return <div className={listRowVariants()}>{inner}</div>
}
