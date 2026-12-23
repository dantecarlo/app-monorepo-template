import {
  type IBuildImageUrlParams,
  type IBuildSignedImageUrlParams,
  type IImageDeliveryPort,
  joinUrlPath
} from '@app/core'

import type { ICreateR2SignedDeliveryParams } from '#src/createR2SignedDelivery.type'
import { R2_DEFAULT_PUBLIC_BASE } from '#src/imageDelivery.constant'
import { signImageUrl } from '#src/signedImageUrl.helper'

export const createR2SignedDelivery = ({
  publicBaseUrl = process.env.R2_PUBLIC_BASE_URL ?? R2_DEFAULT_PUBLIC_BASE,
  signingSecret = process.env.R2_SECRET_ACCESS_KEY
}: ICreateR2SignedDeliveryParams = {}): IImageDeliveryPort => ({
  buildImageUrl: ({ path }: IBuildImageUrlParams): string =>
    joinUrlPath({ base: publicBaseUrl, path }),
  buildSignedImageUrl: async ({
    expiresInSeconds,
    path
  }: IBuildSignedImageUrlParams): Promise<string> => {
    if (!publicBaseUrl || !signingSecret) {
      return joinUrlPath({ base: publicBaseUrl, path })
    }

    return signImageUrl({
      expiresInSeconds,
      secret: signingSecret,
      url: joinUrlPath({ base: publicBaseUrl, path })
    })
  }
})
