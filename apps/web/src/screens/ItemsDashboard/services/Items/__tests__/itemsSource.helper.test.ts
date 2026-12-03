import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

import { ITEMS_API_URL } from '@/screens/ItemsDashboard/services/Items/items.constant'
import {
  answerItem,
  answerItems,
  requestItems
} from '@/screens/ItemsDashboard/services/Items/itemsSource.helper'
import { server } from '@/test/mocks/server'

const FAILED_STATUS = 500

// The in-memory source waits a simulated network delay: run it out at once.
const settle = async <TAnswer>({
  answer
}: {
  answer: Promise<TAnswer>
}): Promise<TAnswer> => {
  await vi.runAllTimersAsync()
  return answer
}

const idsOf = ({ data }: { data: readonly { id: string }[] }) =>
  data.map(({ id }) => id)

describe('answerItems', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  test('answers the items whose title, description or category holds the search, up to the limit', async () => {
    const byTitle = await settle({
      answer: answerItems({ search: 'ONBOARDING' })
    })
    const byDescription = await settle({
      answer: answerItems({ search: 'css variables' })
    })
    const byCategory = await settle({
      answer: answerItems({ search: 'devops' })
    })
    const limited = await settle({ answer: answerItems({ limit: 2 }) })

    expect(idsOf(byTitle)).toEqual(['item_001'])
    expect(idsOf(byDescription)).toEqual(['item_002'])
    expect(idsOf(byCategory)).toEqual(['item_003'])
    expect(idsOf(limited)).toEqual(['item_001', 'item_002'])
    expect(limited.error).toBeNull()
  })
})

describe('answerItem', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  test('answers no data and no error for an id no item has', async () => {
    const answer = await settle({
      answer: answerItem({ itemId: 'does-not-exist' })
    })

    expect(answer).toEqual({ data: null, error: null })
  })
})

describe('requestItems', () => {
  test('answers the status of a request the endpoint refuses', async () => {
    server.use(
      http.get(ITEMS_API_URL, () =>
        HttpResponse.json({ message: 'boom' }, { status: FAILED_STATUS })
      )
    )

    const answer = await requestItems({})

    expect(answer.error).toEqual({ status: FAILED_STATUS })
  })
})
