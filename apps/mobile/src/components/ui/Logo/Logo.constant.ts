import { COLORS } from '@app/tokens'

export const DEFAULT_LOGO_SIZE = 64

export const LOGO_RADIUS = 16

export const LOGO_VIEW_BOX = '0 0 64 64'

// Placeholder brand-mark check path, drawn inside the gradient tile.
export const LOGO_MARK_PATH = 'M20 33.5 L28.5 42 L45 24'

export const LOGO_MARK_STROKE_WIDTH = 4

// Gradient stops for the placeholder tile; swapped per-project with a real asset.
export const LOGO_GRADIENT_FROM = COLORS.accentLight

export const LOGO_GRADIENT_TO = COLORS.accent

export const LOGO_MARK_COLOR = COLORS.accentInk

export const LOGO_GRADIENT_ID = 'logoPlaceholderGradient'

// The gradient runs top to bottom, from its first stop to its last.
export const LOGO_GRADIENT_AXIS = {
  x1: '0',
  x2: '0',
  y1: '0',
  y2: '1'
} as const
export const LOGO_GRADIENT_START = '0'
export const LOGO_GRADIENT_END = '1'

// The tile is filled with the gradient, by its id.
export const LOGO_TILE_FILL = `url(#${LOGO_GRADIENT_ID})`

// The mark is a round stroke with no fill.
export const LOGO_MARK_FRAME = {
  FILL: 'none',
  LINE_CAP: 'round',
  LINE_JOIN: 'round'
} as const
