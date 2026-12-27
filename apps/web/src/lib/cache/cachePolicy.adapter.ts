import { cacheLife, cacheTag } from 'next/cache'

import { CACHE_LIFE } from '@/lib/cache/cachePolicy.constant'
import type {
  CacheLifeType,
  ICachePolicy
} from '@/lib/cache/cachePolicy.type'

// Each profile of the app, set through the overload of cacheLife that Next
// declares for that one profile name.
const setCacheLife: Record<CacheLifeType, () => void> = {
  [CACHE_LIFE.DAYS]: () => cacheLife(CACHE_LIFE.DAYS),
  [CACHE_LIFE.DEFAULT]: () => cacheLife(CACHE_LIFE.DEFAULT),
  [CACHE_LIFE.HOURS]: () => cacheLife(CACHE_LIFE.HOURS),
  [CACHE_LIFE.MAX]: () => cacheLife(CACHE_LIFE.MAX),
  [CACHE_LIFE.MINUTES]: () => cacheLife(CACHE_LIFE.MINUTES),
  [CACHE_LIFE.SECONDS]: () => cacheLife(CACHE_LIFE.SECONDS),
  [CACHE_LIFE.WEEKS]: () => cacheLife(CACHE_LIFE.WEEKS)
}

/**
 * Sets the life profile and the tags of the result of the function under
 * 'use cache' that calls it, once while that function runs. Next throws
 * when it runs outside such a function.
 */
export const applyCachePolicy = ({ life, tags }: ICachePolicy): void => {
  setCacheLife[life]()
  cacheTag(...tags)
}
