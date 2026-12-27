import {
  CACHE_CONTROL_HEADER,
  IMAGE_CACHE_CONTROL_VALUE
} from '@/lib/image-delivery/imageCacheHeaders.constant'
import type { IImageCacheHeader } from '@/lib/image-delivery/imageCacheHeaders.type'

export const buildImageCacheHeaders = (): IImageCacheHeader[] => [
  { key: CACHE_CONTROL_HEADER, value: IMAGE_CACHE_CONTROL_VALUE }
]
