export const ESCAPE_KEY = 'Escape'

// The event the open modal listens to for Escape, and the body overflow that
// holds the page still behind it.
export const KEYDOWN_EVENT = 'keydown'
export const SCROLL_LOCKED_OVERFLOW = 'hidden'

export const MODAL_CLOSE_ICON_SIZE = 16

// The option names of the panel's size; the type file derives the props' union
// from them, and a test holds them to its tv config.
export const MODAL_SIZE = {
  LG: 'lg',
  MD: 'md',
  SM: 'sm'
} as const
