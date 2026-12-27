export type CaptureErrorContextType = {
  queryKey?: string[]
  source: string
}

export interface IOnCaptureErrorParams {
  context: CaptureErrorContextType
  error: unknown
}

export interface ICreateQueryClientParams {
  onCaptureError?: ({ context, error }: IOnCaptureErrorParams) => void
}
