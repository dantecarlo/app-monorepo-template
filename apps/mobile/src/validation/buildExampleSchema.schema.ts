import { z } from 'zod'

import type { IBuildExampleSchemaParams } from '@/validation/buildExampleSchema.type'
import {
  EXAMPLE_SCHEMA_MESSAGE,
  NOTE_MAX_LENGTH,
  QUANTITY_MAX,
  QUANTITY_MIN
} from '@/validation/validation.constant'

export const buildExampleSchema = ({ t }: IBuildExampleSchemaParams) => {
  const exampleSchema = z.object({
    label: z
      .string()
      .min(1, t({ key: EXAMPLE_SCHEMA_MESSAGE.LABEL_REQUIRED }))
      .max(
        NOTE_MAX_LENGTH,
        t({ key: EXAMPLE_SCHEMA_MESSAGE.LABEL_TOO_LONG })
      ),
    quantity: z
      .number()
      .int()
      .min(QUANTITY_MIN, t({ key: EXAMPLE_SCHEMA_MESSAGE.QUANTITY_MIN }))
      .max(QUANTITY_MAX, t({ key: EXAMPLE_SCHEMA_MESSAGE.QUANTITY_MAX }))
  })

  return { exampleSchema }
}
