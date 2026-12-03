import { describe, expect, test } from 'vitest'

import { QueryKeySegmentEnum } from '@/lib/query/queryKeys.constant'
import { AUTH_MUTATION_KEYS } from '@/screens/Login/services/Auth/auth.constant'

describe('AUTH_MUTATION_KEYS', () => {
  test('builds the sign-in mutation key from QueryKeySegmentEnum segments', () => {
    expect(AUTH_MUTATION_KEYS.signIn).toEqual([
      QueryKeySegmentEnum.AUTH,
      QueryKeySegmentEnum.SIGN_IN
    ])
  })
})
