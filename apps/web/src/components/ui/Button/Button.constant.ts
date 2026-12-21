// The option names of each variant of the block's tv config; the type file
// derives the props' unions from them, and a test holds them to the config.
export const BUTTON_SIZE_VARIANTS = ['lg', 'md', 'sm'] as const
export const BUTTON_VARIANT_VARIANTS = [
  'ghost',
  'primary',
  'secondary'
] as const
