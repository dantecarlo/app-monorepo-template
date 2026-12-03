import { describe, expect, test } from 'vitest'

import { QueryKeySegmentEnum } from '@/lib/query/queryKeys.constant'
import { ITEMS_QUERY_KEYS } from '@/screens/ItemsDashboard/services/Items/items.constant'
import { createTestQueryClient } from '@/test/query.helper'

const REGISTERED: ReadonlySet<unknown> = new Set(
  Object.values(QueryKeySegmentEnum)
)

describe('ITEMS_QUERY_KEYS', () => {
  test('builds every items key from QueryKeySegmentEnum segments', () => {
    const keys = [
      ITEMS_QUERY_KEYS.all,
      ITEMS_QUERY_KEYS.detail({ id: 'probe-value' }),
      ITEMS_QUERY_KEYS.list({ limit: 7, search: 'probe-value' })
    ]
    const strings = keys.flatMap((key) =>
      key.filter((segment) => typeof segment === 'string')
    )

    expect(strings.filter((segment) => !REGISTERED.has(segment))).toEqual(
      []
    )
  })

  test('puts the list search and limit and the detail id in a trailing params object', () => {
    expect(ITEMS_QUERY_KEYS.list({ limit: 10, search: 'alice' })).toEqual([
      'items',
      'list',
      { limit: 10, search: 'alice' }
    ])
    expect(
      ITEMS_QUERY_KEYS.list({ limit: 20, search: 'alice' })
    ).not.toEqual(ITEMS_QUERY_KEYS.list({ limit: 10, search: 'alice' }))
    expect(ITEMS_QUERY_KEYS.detail({ id: 'item_001' })).toEqual([
      'items',
      'detail',
      { id: 'item_001' }
    ])
  })

  test('keeps the limit in the list key when no search is given', () => {
    expect(ITEMS_QUERY_KEYS.list({ limit: 50 })).toEqual([
      'items',
      'list',
      { limit: 50, search: '' }
    ])
    expect(ITEMS_QUERY_KEYS.list({ limit: 50, search: '' })).toEqual(
      ITEMS_QUERY_KEYS.list({ limit: 50 })
    )
  })

  test('invalidates every items query through the items all key', async () => {
    const client = createTestQueryClient()
    const listKey = ITEMS_QUERY_KEYS.list({ limit: 50, search: 'alice' })
    const detailKey = ITEMS_QUERY_KEYS.detail({ id: 'item_001' })
    client.setQueryData(listKey, [])
    client.setQueryData(detailKey, null)

    await client.invalidateQueries({ queryKey: ITEMS_QUERY_KEYS.all })

    expect(client.getQueryState(listKey)?.isInvalidated).toBe(true)
    expect(client.getQueryState(detailKey)?.isInvalidated).toBe(true)
  })
})
