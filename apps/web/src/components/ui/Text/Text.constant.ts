// The element a Text renders when its caller names none.
export const TEXT_DEFAULT_ELEMENT = 'span'

// The option names of each variant of the block's tv config; the type file
// derives the props' unions from them, and a test holds them to the config.
export const TEXT_TONE_VARIANTS = [
  'accent',
  'danger',
  'primary',
  'secondary',
  'success',
  'tertiary',
  'warning'
] as const
export const TEXT_VARIANT_VARIANTS = [
  'amount',
  'amountHero',
  'body',
  'caption',
  'eyebrow',
  'heading',
  'label',
  'small',
  'title'
] as const
export const TEXT_WEIGHT_VARIANTS = ['bold', 'medium', 'semibold'] as const
