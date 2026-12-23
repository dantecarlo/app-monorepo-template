export const ERROR_STATE_NAMESPACE = 'components.errorState' as const

// The strokes of the error-state glyph: a warning triangle, its bar and its
// dot.
export const ERROR_STATE_ICON_PATHS = [
  'm10.29 3.86-8.2 14.2A2 2 0 0 0 3.77 21h16.46a2 2 0 0 0 1.68-3.09l-8.2-14.2a2 2 0 0 0-3.42 0z',
  'M12 9v4',
  'M12 17h.01'
] as const

// The codes are the data state's (@app/ui-contracts), so a state's error
// reaches ErrorState as it is.
export { DataErrorCodeEnum as ErrorStateCodeEnum } from '@app/ui-contracts'
