// The options of each variant of the block's tv config, by name: the type file
// derives the props' unions from them, a call site passes a member, and a
// test holds their values to the config.
export const GLASS_CARD_PADDING = {
  LG: 'lg',
  MD: 'md',
  NONE: 'none'
} as const
export const GLASS_CARD_RADIUS = {
  LG: 'lg',
  XL: 'xl'
} as const
