import { describe, expect, test } from 'vitest'

import {
  QueryKeySegmentEnum,
  STRUCTURAL_QUERY_KEY_SEGMENTS
} from '@/lib/query/queryKeys.constant'

describe('QueryKeySegmentEnum', () => {
  test('keeps every value of QueryKeySegmentEnum as a structural segment, and nothing else', () => {
    expect([...STRUCTURAL_QUERY_KEY_SEGMENTS].sort()).toEqual(
      Object.values(QueryKeySegmentEnum).sort()
    )
  })
})
