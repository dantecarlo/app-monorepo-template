export const ERROR_STATE_NAMESPACE = 'components.errorState' as const

// The codes are the data state's (@app/ui-contracts), so a state's error
// reaches ErrorState as it is.
export { DataErrorCodeEnum as ErrorStateCodeEnum } from '@app/ui-contracts'

export const ERROR_STATE_GLYPH = '⚠'
