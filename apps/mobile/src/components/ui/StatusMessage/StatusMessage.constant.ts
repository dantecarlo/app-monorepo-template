import type { StatusMessageToneType } from '@/components/ui/StatusMessage/StatusMessage.type'

// The tones the block takes, each with the style key of its illustration.
export const STATUS_MESSAGE_TONE = {
  EMPTY: 'empty',
  ERROR: 'error',
  INFO: 'info',
  SUCCESS: 'success',
  WALL: 'wall'
} as const

export const STATUS_MESSAGE_ILLUSTRATION_BY_TONE = {
  empty: 'illustrationEmpty',
  error: 'illustrationError',
  info: 'illustrationInfo',
  success: 'illustrationSuccess',
  wall: 'illustrationWall'
} as const satisfies Record<StatusMessageToneType, string>

export const STATUS_MESSAGE_ALERT_TONE: StatusMessageToneType = 'error'
