import { describe, expect, expectTypeOf, test } from 'vitest'

import { toQueryKey } from '@/lib/query/queryKey.helper'
import { QueryKeySegmentEnum } from '@/lib/query/queryKeys.constant'

describe('toQueryKey', () => {
  test('builds the segments followed by one params object', () => {
    const key = toQueryKey({
      params: { limit: 10, search: 'alice' },
      segments: [QueryKeySegmentEnum.ITEMS, QueryKeySegmentEnum.LIST]
    })

    expect(key).toEqual([
      QueryKeySegmentEnum.ITEMS,
      QueryKeySegmentEnum.LIST,
      { limit: 10, search: 'alice' }
    ])
  })

  test('a key with no params is its segments alone', () => {
    const key = toQueryKey({ segments: [QueryKeySegmentEnum.ITEMS] })

    expect(key).toEqual([QueryKeySegmentEnum.ITEMS])
  })

  test('keeps the type of each element', () => {
    const key = toQueryKey({
      params: { id: 'item_001' },
      segments: [QueryKeySegmentEnum.ITEMS]
    })

    expect(key).toHaveLength(2)
    expectTypeOf(key).toEqualTypeOf<
      readonly [QueryKeySegmentEnum.ITEMS, { id: string }]
    >()
  })
})
