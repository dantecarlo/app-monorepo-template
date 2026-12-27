import type { IToCaptureErrorParams } from '@/lib/observability/toCaptureError.type'

export const toCaptureError =
  ({ observability }: IToCaptureErrorParams) =>
  ({
    ctx,
    error
  }: {
    ctx: { queryKey?: string[]; source: string }
    error: unknown
  }): void => {
    observability.captureError({ context: ctx, error })
  }
