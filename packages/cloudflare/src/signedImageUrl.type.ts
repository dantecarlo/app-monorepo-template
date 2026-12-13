import type { SIGNED_IMAGE_URL_REJECTION } from '#src/signedImageUrl.constant'

export type SignedImageUrlRejectionType =
  (typeof SIGNED_IMAGE_URL_REJECTION)[keyof typeof SIGNED_IMAGE_URL_REJECTION]

export interface ISignImageUrlParams {
  expiresInSeconds: number
  secret: string
  url: string
}

export interface IVerifySignedImageUrlParams {
  nowInSeconds?: number
  secret: string
  url: string
}

// A valid URL carries no reason; a rejected one always names its reason.
export type SignedImageUrlVerificationType =
  | { reason: SignedImageUrlRejectionType; valid: false }
  | { valid: true }
