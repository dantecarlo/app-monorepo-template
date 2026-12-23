// The options of each variant of the block's tv config, by name: the type file
// derives the props' unions from them, a call site passes a member, and a
// test holds their values to the config.
export const BUTTON_SIZE = {
  LG: 'lg',
  MD: 'md',
  SM: 'sm'
} as const
export const BUTTON_VARIANT = {
  GHOST: 'ghost',
  PRIMARY: 'primary',
  SECONDARY: 'secondary'
} as const
