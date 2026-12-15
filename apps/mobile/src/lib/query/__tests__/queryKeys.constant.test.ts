import { describe, expect, test } from 'vitest'

import { structuralQueryKeySegments } from '@/lib/query/queryKeys.constant'
import { QueryKeySegmentEnum } from '@/lib/query/queryKeys.type'

describe('QueryKeySegmentEnum', () => {
  test('keeps every value of QueryKeySegmentEnum as a structural segment, and nothing else', () => {
    expect([...structuralQueryKeySegments].sort()).toEqual(
      Object.values(QueryKeySegmentEnum).sort()
    )
  })
})
