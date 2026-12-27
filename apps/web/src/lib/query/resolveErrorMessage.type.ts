export interface IResolveErrorMessageParams {
  error: unknown
  errorMessage?: string
  fallback: string
  hasKey: ({ key }: { key: string }) => boolean
  translate: ({ key }: { key: string }) => string
}
