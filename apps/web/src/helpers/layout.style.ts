// Shared layout classes of the web app: positioning only. A screen or a route
// entry composes these; the look of what it places lives in a component
// (AGENTS.md § Styling lives in the components).

export const LAYOUT = {
  CONTENT_AREA: 'relative z-10',
  FULL_HEIGHT: 'min-h-screen',
  MAX_WIDTH: 'max-w-content mx-auto',
  SCREEN_PADDING: 'px-4',
  SECTION_GAP: 'space-y-4'
} as const

// A page's column: the content width, centred, with the screen's padding.
export const PAGE_COLUMN = `${LAYOUT.MAX_WIDTH} ${LAYOUT.SCREEN_PADDING}`
