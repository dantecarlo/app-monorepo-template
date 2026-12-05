import { QueryClient } from '@tanstack/react-query'
import { describe, expect, test } from 'vitest'

import {
  fromAppQueryClient,
  toAppQueryClient
} from '@/lib/query/appQueryClient.adapter'

describe('appQueryClient', () => {
  test('hands back the client it wrapped', () => {
    const client = new QueryClient()

    expect(
      fromAppQueryClient({ client: toAppQueryClient({ client }) })
    ).toBe(client)
  })
})
