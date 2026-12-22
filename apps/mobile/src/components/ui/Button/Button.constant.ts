import { OPACITY } from '@app/tokens'

export const PRESS_OPACITY = OPACITY.pressed

// The spinner takes the colour of the label it stands in for.
export const BUTTON_SPINNER_COLOR = 'currentColor'
export const BUTTON_SIZE_VARIANTS = ['sm', 'md', 'lg'] as const
export const BUTTON_VARIANT_VARIANTS = [
  'primary',
  'secondary',
  'ghost'
] as const
