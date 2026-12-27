import {
  EMPTY_TEXT,
  type IBuildImageUrlParams,
  type IBuildSignedImageUrlParams,
  type IImageDeliveryPort,
  URL_PATH_SEPARATOR
} from '@app/core'

import type { ICreateCloudflareImagesDeliveryParams } from '#src/createCloudflareImagesDelivery.type'
import {
  CLOUDFLARE_IMAGES_DEFAULT_VARIANT,
  CLOUDFLARE_IMAGES_DELIVERY_BASE
} from '#src/imageDelivery.constant'
import { signImageUrl } from '#src/signedImageUrl.helper'

const buildPublicUrl = ({
  accountHash,
  path,
  variant
}: {
  accountHash: string
  path: string
  variant: string
}): string =>
  [
    CLOUDFLARE_IMAGES_DELIVERY_BASE,
    accountHash,
    path.replace(/^\//, EMPTY_TEXT),
    variant
  ].join(URL_PATH_SEPARATOR)

export const createCloudflareImagesDelivery = ({
  accountHash = process.env.CLOUDFLARE_IMAGES_ACCOUNT_HASH,
  signingKey = process.env.CLOUDFLARE_IMAGES_SIGNING_KEY,
  variant = CLOUDFLARE_IMAGES_DEFAULT_VARIANT
}: ICreateCloudflareImagesDeliveryParams = {}): IImageDeliveryPort => {
  const buildImageUrl = ({ path }: IBuildImageUrlParams): string =>
    accountHash ? buildPublicUrl({ accountHash, path, variant }) : path

  return {
    buildImageUrl,
    buildSignedImageUrl: async ({
      expiresInSeconds,
      path
    }: IBuildSignedImageUrlParams): Promise<string> => {
      if (!accountHash || !signingKey) return buildImageUrl({ path })

      return signImageUrl({
        expiresInSeconds,
        secret: signingKey,
        url: buildPublicUrl({ accountHash, path, variant })
      })
    }
  }
}
