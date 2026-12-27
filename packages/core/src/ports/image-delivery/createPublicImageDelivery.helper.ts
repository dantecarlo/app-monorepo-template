import type { ICreatePublicImageDeliveryParams } from '#src/ports/image-delivery/createPublicImageDelivery.type'
import type {
  IBuildImageUrlParams,
  IBuildSignedImageUrlParams,
  IImageDeliveryPort
} from '#src/ports/image-delivery/IImageDeliveryPort.type'

const toPublicUrl = ({
  baseUrl,
  path
}: {
  baseUrl: string
  path: string
}) =>
  baseUrl
    ? `${baseUrl.replace(/\/$/, '')}/${path.replace(/^\//, '')}`
    : path

export const createPublicImageDelivery = ({
  baseUrl = ''
}: ICreatePublicImageDeliveryParams = {}): IImageDeliveryPort => ({
  buildImageUrl: ({ path }: IBuildImageUrlParams): string =>
    toPublicUrl({ baseUrl, path }),
  buildSignedImageUrl: async ({
    path
  }: IBuildSignedImageUrlParams): Promise<string> =>
    toPublicUrl({ baseUrl, path })
})
