// The options of each variant of the block's tv config, by name: the type file
// derives the props' unions from them, a call site passes a member, and a
// test holds their values to the config.
export const LOADING_SKELETON_ROUNDED = {
  FULL: 'full',
  LG: 'lg',
  MD: 'md',
  SM: 'sm'
} as const

// A bar is sized by its props; a section fills its section's width.
export const LOADING_SKELETON_SHAPE = {
  BAR: 'bar',
  SECTION: 'section'
} as const
