import type { SupportedLanguageType } from '@app/i18n'

export interface IGetSafeLanguageParams {
  tag: string | null | undefined
}

export interface ISetLanguageParams {
  language: SupportedLanguageType
}

export interface IToSupportedLanguageParams {
  value: string
}
