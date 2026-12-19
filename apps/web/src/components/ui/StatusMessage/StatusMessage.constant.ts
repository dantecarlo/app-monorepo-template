import type { StatusMessageToneType } from '@/components/ui/StatusMessage/StatusMessage.type'

// The option names of the block's tone variant; the type file derives the props' union
// from them, and a test holds them to the config.
export const STATUS_MESSAGE_TONE_VARIANTS = [
  'empty',
  'error',
  'info',
  'success',
  'wall'
] as const

export const STATUS_MESSAGE_ALERT_TONE: StatusMessageToneType = 'error'
