import type { ICreatePublicImageDeliveryParams } from '#src/ports/image-delivery/createPublicImageDelivery.type'
import type {
  IBuildImageUrlParams,
  IBuildSignedImageUrlParams,
  IImageDeliveryPort
} from '#src/ports/image-delivery/IImageDeliveryPort.type'
import { joinUrlPath } from '#src/utils/joinUrlPath.helper'
import { EMPTY_TEXT } from '#src/utils/text.constant'

export const createPublicImageDelivery = ({
  baseUrl = EMPTY_TEXT
}: ICreatePublicImageDeliveryParams = {}): IImageDeliveryPort => ({
  buildImageUrl: ({ path }: IBuildImageUrlParams): string =>
    joinUrlPath({ base: baseUrl, path }),
  buildSignedImageUrl: async ({
    path
  }: IBuildSignedImageUrlParams): Promise<string> =>
    joinUrlPath({ base: baseUrl, path })
})
