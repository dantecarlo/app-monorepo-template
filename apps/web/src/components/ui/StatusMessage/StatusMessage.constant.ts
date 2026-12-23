import type { StatusMessageToneType } from '@/components/ui/StatusMessage/StatusMessage.type'

// The option names of the block's tone variant; the type file derives the props' union
// from them, and a test holds them to the config.
export const STATUS_MESSAGE_TONE = {
  EMPTY: 'empty',
  ERROR: 'error',
  INFO: 'info',
  SUCCESS: 'success',
  WALL: 'wall'
} as const

// The size and the stroke of the status illustrations, the empty and the
// error glyph.
export const STATUS_ICON_SIZE = 28
export const STATUS_ICON_STROKE_WIDTH = 1.5

export const STATUS_MESSAGE_ALERT_TONE: StatusMessageToneType = 'error'
