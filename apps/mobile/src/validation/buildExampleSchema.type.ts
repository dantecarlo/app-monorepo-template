import type { z } from 'zod'

import type { buildExampleSchema } from '@/validation/buildExampleSchema.schema'

export type TranslateFnType = ({ key }: { key: string }) => string

export interface IBuildExampleSchemaParams {
  t: TranslateFnType
}

export type ExampleFormValuesType = z.infer<
  ReturnType<typeof buildExampleSchema>['exampleSchema']
>
