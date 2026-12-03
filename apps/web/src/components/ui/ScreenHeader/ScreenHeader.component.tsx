import type { JSX } from 'react'

import { IconButton } from '@/components/ui/IconButton/IconButton.component'
import { screenHeaderVariants } from '@/components/ui/ScreenHeader/ScreenHeader.style'
import type { IScreenHeaderProps } from '@/components/ui/ScreenHeader/ScreenHeader.type'

export const ScreenHeader = ({
  actionLabel,
  actionName,
  backLabel,
  elevated,
  onAction,
  onBack,
  title
}: IScreenHeaderProps): JSX.Element => {
  const slots = screenHeaderVariants({ elevated })
  const hasAction =
    actionName !== undefined &&
    actionLabel !== undefined &&
    onAction !== undefined

  return (
    <header className={slots.root()}>
      <div className={slots.slot()}>
        {onBack !== undefined && (
          <IconButton
            accessibilityLabel={backLabel}
            name="chevron-left"
            onClick={onBack}
          />
        )}
      </div>

      <h1 className={slots.title()}>{title}</h1>

      <div className={slots.slot()}>
        {hasAction ? (
          <IconButton
            accessibilityLabel={actionLabel}
            name={actionName}
            onClick={onAction}
          />
        ) : null}
      </div>
    </header>
  )
}
