import type { IAppTranslator } from '@app/i18n'
import type { z } from 'zod'

import type { buildExampleSchema } from '@/validation/buildExampleSchema.schema'

// The seam's translator, which holds a key to the catalogs.
export type TranslateFnType = IAppTranslator['t']

export interface IBuildExampleSchemaParams {
  t: TranslateFnType
}

export type ExampleFormValuesType = z.infer<
  ReturnType<typeof buildExampleSchema>['exampleSchema']
>
