import { toQueryKey } from '@/lib/query/queryKey.helper'
import { QueryKeySegmentEnum } from '@/lib/query/queryKeys.constant'

/** The auth domain's mutation keys, built from the registered segments. */
export const AUTH_MUTATION_KEYS = {
  signIn: toQueryKey({
    segments: [QueryKeySegmentEnum.AUTH, QueryKeySegmentEnum.SIGN_IN]
  })
}
