import {
  beforeEach,
  describe,
  expect,
  expectTypeOf,
  test,
  vi
} from 'vitest'

// The SSR SDK's factory, recorded, so the test reads what the package asks
// of it and what it hands back.
const { mockCreateServerClient, sdkClient } = vi.hoisted(() => ({
  mockCreateServerClient: vi.fn(),
  sdkClient: { auth: {} }
}))

vi.mock('@supabase/ssr', () => ({
  createServerClient: mockCreateServerClient
}))

import { fromBackendClient } from '@/backendClient.adapter'
import type { BackendClientType } from '@/backendClient.type'
import { createSupabaseServerClient } from '@/server.adapter'

const PROJECT = {
  anonKey: 'public-anon-key',
  url: 'https://project.supabase.co'
}

const REQUEST_COOKIES = [{ name: 'sb-session', value: 'token' }]
const COOKIES_TO_SET = [
  { name: 'sb-session', options: { path: '/' }, value: 'refreshed' }
]
const NO_STORE = { 'Cache-Control': 'private, no-store' }

const COOKIES = {
  getAll: vi.fn(() => REQUEST_COOKIES),
  setAll: vi.fn()
}

// The cookie methods the package handed the SDK's factory.
const sdkCookies = () => mockCreateServerClient.mock.calls[0]?.[2]?.cookies

describe('createSupabaseServerClient', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockCreateServerClient.mockReturnValue(sdkClient)
  })

  test('creates the SSR client over the cookie store it is handed', () => {
    const client = createSupabaseServerClient({
      ...PROJECT,
      cookies: COOKIES
    })

    expect(mockCreateServerClient).toHaveBeenCalledOnce()
    expect(mockCreateServerClient).toHaveBeenCalledWith(
      PROJECT.url,
      PROJECT.anonKey,
      { cookies: expect.any(Object) }
    )
    expect(sdkCookies().getAll()).toBe(REQUEST_COOKIES)
    expect(fromBackendClient({ client })).toBe(sdkClient)
  })

  test('hands the store the cookies and headers the SDK sets, as one object', () => {
    createSupabaseServerClient({ ...PROJECT, cookies: COOKIES })

    sdkCookies().setAll(COOKIES_TO_SET, NO_STORE)

    expect(COOKIES.setAll).toHaveBeenCalledExactlyOnceWith({
      cookies: COOKIES_TO_SET,
      headers: NO_STORE
    })
  })

  test('returns the opaque backend client', () => {
    expectTypeOf(
      createSupabaseServerClient
    ).returns.toEqualTypeOf<BackendClientType>()
  })
})
