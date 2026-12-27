import type { AppError } from '@app/core'
import { buildServiceError } from '@app/core'

import type { IBuildSupabaseServiceErrorParams } from '#src/buildSupabaseServiceError.type'
import { mapSupabaseError } from '#src/mapSupabaseError.adapter'

export const buildSupabaseServiceError = ({
  error
}: IBuildSupabaseServiceErrorParams): AppError =>
  buildServiceError({ error, mapper: mapSupabaseError })
