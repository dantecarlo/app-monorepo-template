import type { IToCaptureErrorParams } from '@/lib/observability/toCaptureError.type'
import type { IOnCaptureErrorParams } from '@/lib/query/createQueryClient.type'

export const toCaptureError =
  ({ observability }: IToCaptureErrorParams) =>
  ({ context, error }: IOnCaptureErrorParams): void => {
    observability.captureError({ context, error })
  }
