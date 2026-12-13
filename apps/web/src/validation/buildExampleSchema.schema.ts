import { z } from 'zod'

import type { IBuildExampleSchemaParams } from '@/validation/buildExampleSchema.type'
import {
  NOTE_MAX_LENGTH,
  QUANTITY_MAX,
  QUANTITY_MIN
} from '@/validation/validation.constant'

export const buildExampleSchema = ({ t }: IBuildExampleSchemaParams) => {
  const exampleSchema = z.object({
    label: z
      .string()
      .min(1, t({ key: 'validation.example.labelRequired' }))
      .max(NOTE_MAX_LENGTH, t({ key: 'validation.example.labelTooLong' })),
    quantity: z
      .number()
      .int()
      .min(QUANTITY_MIN, t({ key: 'validation.example.quantityMin' }))
      .max(QUANTITY_MAX, t({ key: 'validation.example.quantityMax' }))
  })

  return { exampleSchema }
}
