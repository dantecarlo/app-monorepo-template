import { URL_PATH_SEPARATOR } from '#src/ports/image-delivery/createPublicImageDelivery.constant'
import type { ICreatePublicImageDeliveryParams } from '#src/ports/image-delivery/createPublicImageDelivery.type'
import type {
  IBuildImageUrlParams,
  IBuildSignedImageUrlParams,
  IImageDeliveryPort
} from '#src/ports/image-delivery/IImageDeliveryPort.type'
import { EMPTY_TEXT } from '#src/utils/text.constant'

const toPublicUrl = ({
  baseUrl,
  path
}: {
  baseUrl: string
  path: string
}) =>
  baseUrl
    ? [
        baseUrl.replace(/\/$/, EMPTY_TEXT),
        path.replace(/^\//, EMPTY_TEXT)
      ].join(URL_PATH_SEPARATOR)
    : path

export const createPublicImageDelivery = ({
  baseUrl = EMPTY_TEXT
}: ICreatePublicImageDeliveryParams = {}): IImageDeliveryPort => ({
  buildImageUrl: ({ path }: IBuildImageUrlParams): string =>
    toPublicUrl({ baseUrl, path }),
  buildSignedImageUrl: async ({
    path
  }: IBuildSignedImageUrlParams): Promise<string> =>
    toPublicUrl({ baseUrl, path })
})
