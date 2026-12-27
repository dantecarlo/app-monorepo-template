import type { TranslationKeyType } from '@app/i18n'

export const NOTE_MAX_LENGTH = 500
export const QUANTITY_MIN = 1
export const QUANTITY_MAX = 9999

// The catalog key of each message the example schema gives.
export const EXAMPLE_SCHEMA_MESSAGE = {
  LABEL_REQUIRED: 'helper.validation.labelRequired',
  LABEL_TOO_LONG: 'helper.validation.labelTooLong',
  QUANTITY_MAX: 'helper.validation.quantityMax',
  QUANTITY_MIN: 'helper.validation.quantityMin'
} as const satisfies Record<string, TranslationKeyType>
