import type { ThemeEnumType } from '@app/tokens'

export interface IGetSafeThemeParams {
  value: string | null | undefined
}

export interface ISetThemeParams {
  theme: ThemeEnumType
}

export interface ILoadParams {
  /** What the device's appearance reports: the mock's dark by default. */
  appearance?: 'dark' | 'light' | null
  /** The theme an earlier session stored, if any. */
  stored?: string
}
