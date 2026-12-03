// The option names of the block's tone variant, and the union its props take;
// the block's constant test holds them to the config.
export const STATUS_MESSAGE_TONE_VARIANTS = [
  'empty',
  'error',
  'info',
  'success',
  'wall'
] as const
export type StatusMessageToneType =
  (typeof STATUS_MESSAGE_TONE_VARIANTS)[number]

export const STATUS_MESSAGE_ALERT_TONE: StatusMessageToneType = 'error'
