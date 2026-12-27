// What a toast tells: a success, an error, a note or a warning.
export const TOAST_VARIANT = {
  ERROR: 'error',
  INFO: 'info',
  SUCCESS: 'success',
  WARNING: 'warning'
} as const

// How long a toast stays before it dismisses itself.
export const AUTO_DISMISS_MS = 4_000
