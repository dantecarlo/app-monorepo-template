import { describe, expect, test } from 'vitest'

import { QueryKeySegmentEnum } from '@/lib/query/queryKeys.type'
import { itemsQueryKeys } from '@/services/Items/items.constant'
import { createTestQueryClient } from '@/test/query.helper'

const registered: ReadonlySet<unknown> = new Set(
  Object.values(QueryKeySegmentEnum)
)

describe('itemsQueryKeys', () => {
  test('builds every items key from QueryKeySegmentEnum segments', () => {
    const keys = [
      itemsQueryKeys.all,
      itemsQueryKeys.detail({ id: 'probe-value' }),
      itemsQueryKeys.list({ limit: 7, search: 'probe-value' })
    ]
    const strings = keys.flatMap((key) =>
      key.filter((segment) => typeof segment === 'string')
    )

    expect(strings.filter((segment) => !registered.has(segment))).toEqual(
      []
    )
  })

  test('puts the list search and limit and the detail id in a trailing params object', () => {
    expect(itemsQueryKeys.list({ limit: 10, search: 'alice' })).toEqual([
      'items',
      'list',
      { limit: 10, search: 'alice' }
    ])
    expect(
      itemsQueryKeys.list({ limit: 20, search: 'alice' })
    ).not.toEqual(itemsQueryKeys.list({ limit: 10, search: 'alice' }))
    expect(itemsQueryKeys.detail({ id: 'item_001' })).toEqual([
      'items',
      'detail',
      { id: 'item_001' }
    ])
  })

  test('keeps the limit in the list key when no search is given', () => {
    expect(itemsQueryKeys.list({ limit: 50 })).toEqual([
      'items',
      'list',
      { limit: 50, search: '' }
    ])
    expect(itemsQueryKeys.list({ limit: 50, search: '' })).toEqual(
      itemsQueryKeys.list({ limit: 50 })
    )
  })

  test('invalidates every items query through the items all key', async () => {
    const client = createTestQueryClient()
    const listKey = itemsQueryKeys.list({ limit: 50, search: 'alice' })
    const detailKey = itemsQueryKeys.detail({ id: 'item_001' })
    client.setQueryData(listKey, [])
    client.setQueryData(detailKey, null)

    await client.invalidateQueries({ queryKey: itemsQueryKeys.all })

    expect(client.getQueryState(listKey)?.isInvalidated).toBe(true)
    expect(client.getQueryState(detailKey)?.isInvalidated).toBe(true)
  })
})
