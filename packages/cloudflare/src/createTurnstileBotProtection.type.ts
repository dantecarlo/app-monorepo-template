export interface ISiteverifyResponse {
  challenge_ts?: string
  'error-codes'?: string[]
  hostname?: string
  success: boolean
}

export interface ICreateTurnstileBotProtectionParams {
  secretKey?: string
}
