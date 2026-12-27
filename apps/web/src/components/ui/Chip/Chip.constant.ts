// The options of each variant of the block's tv config, by name: the type file
// derives the props' unions from them, a call site passes a member, and a
// test holds their values to the config.
export const CHIP_VARIANT = {
  ACCENT: 'accent',
  GLASS: 'glass',
  NEUTRAL: 'neutral',
  SUCCESS: 'success'
} as const
