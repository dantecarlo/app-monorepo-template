// The option names of the tone of the badge and of its dot; the type file
// derives the props' unions from them, and a test holds them to both tv configs.
export const STATUS_BADGE_TONE = {
  DANGER: 'danger',
  NEUTRAL: 'neutral',
  SUCCESS: 'success',
  WARNING: 'warning'
} as const
