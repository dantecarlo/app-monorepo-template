export interface ICreateQueryClientParams {
  onCaptureError?: ({
    ctx,
    error
  }: {
    ctx: { queryKey?: string[]; source: string }
    error: unknown
  }) => void
}
