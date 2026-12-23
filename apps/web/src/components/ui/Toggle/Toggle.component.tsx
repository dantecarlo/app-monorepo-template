import type { JSX } from 'react'

import {
  toggleKnobVariants,
  toggleTrackVariants
} from '@/components/ui/Toggle/Toggle.style'
import type { IToggleProps } from '@/components/ui/Toggle/Toggle.type'

export const Toggle = ({
  accessibilityLabel,
  disabled,
  onValueChange,
  value
}: IToggleProps): JSX.Element => (
  <button
    aria-checked={value}
    aria-label={accessibilityLabel}
    className={toggleTrackVariants({ checked: value })}
    disabled={disabled}
    onClick={() => onValueChange(!value)}
    role="switch"
    type="button"
  >
    <span className={toggleKnobVariants({ checked: value })} />
  </button>
)
