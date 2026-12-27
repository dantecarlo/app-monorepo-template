export interface IPostgrestErrorLike {
  code: string
  details: string | null
  hint: string | null
  message: string
  status?: number
}
