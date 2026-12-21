import type { JSX } from 'react'

import { Icon } from '@/components/ui/Icon/Icon.component'
import { ICON_BUTTON_DEFAULT_ICON_SIZE } from '@/components/ui/IconButton/IconButton.constant'
import { iconButtonVariants } from '@/components/ui/IconButton/IconButton.style'
import type { IIconButtonProps } from '@/components/ui/IconButton/IconButton.type'

export const IconButton = ({
  accessibilityLabel,
  'aria-controls': ariaControls,
  'aria-describedby': ariaDescribedBy,
  'aria-expanded': ariaExpanded,
  'aria-haspopup': ariaHasPopup,
  'aria-pressed': ariaPressed,
  disabled,
  name,
  onClick,
  variant
}: IIconButtonProps): JSX.Element => (
  <button
    aria-controls={ariaControls}
    aria-describedby={ariaDescribedBy}
    aria-expanded={ariaExpanded}
    aria-haspopup={ariaHasPopup}
    aria-label={accessibilityLabel}
    aria-pressed={ariaPressed}
    className={iconButtonVariants({ variant })}
    disabled={disabled}
    onClick={onClick}
    type="button"
  >
    <Icon decorative name={name} size={ICON_BUTTON_DEFAULT_ICON_SIZE} />
  </button>
)
