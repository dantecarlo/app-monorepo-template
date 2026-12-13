export interface IErrorKeyParams {
  key: string
}

export interface IResolveErrorMessageParams {
  error: unknown
  errorMessage?: string
  fallback: string
  hasKey: ({ key }: IErrorKeyParams) => boolean
  translate: ({ key }: IErrorKeyParams) => string
}
