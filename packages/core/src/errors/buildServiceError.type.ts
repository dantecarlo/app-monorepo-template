import type { IServiceErrorMapper } from '#src/errors/IServiceErrorMapper.type'

export interface IBuildServiceErrorParams {
  error: unknown
  mapper?: IServiceErrorMapper
}
