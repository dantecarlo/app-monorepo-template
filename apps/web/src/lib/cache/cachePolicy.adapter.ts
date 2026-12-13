import { cacheLife, cacheTag } from 'next/cache'

import { CACHE_LIFE_ENUM } from '@/lib/cache/cachePolicy.constant'
import type {
  CacheLifeType,
  ICachePolicy
} from '@/lib/cache/cachePolicy.type'

// Each profile of the app, set through the overload of cacheLife that Next
// declares for that one profile name.
const setCacheLife: Record<CacheLifeType, () => void> = {
  [CACHE_LIFE_ENUM.DAYS]: () => cacheLife(CACHE_LIFE_ENUM.DAYS),
  [CACHE_LIFE_ENUM.DEFAULT]: () => cacheLife(CACHE_LIFE_ENUM.DEFAULT),
  [CACHE_LIFE_ENUM.HOURS]: () => cacheLife(CACHE_LIFE_ENUM.HOURS),
  [CACHE_LIFE_ENUM.MAX]: () => cacheLife(CACHE_LIFE_ENUM.MAX),
  [CACHE_LIFE_ENUM.MINUTES]: () => cacheLife(CACHE_LIFE_ENUM.MINUTES),
  [CACHE_LIFE_ENUM.SECONDS]: () => cacheLife(CACHE_LIFE_ENUM.SECONDS),
  [CACHE_LIFE_ENUM.WEEKS]: () => cacheLife(CACHE_LIFE_ENUM.WEEKS)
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
