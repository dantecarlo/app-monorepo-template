import { SERVICE_ERROR_CODE } from '@app/core'
import { describe, expect, test } from 'vitest'

import { mapSupabaseError } from '@/mapSupabaseError.adapter'
import type { IPostgrestErrorLike } from '@/mapSupabaseError.type'

const HTTP_FORBIDDEN = 403
const HTTP_NOT_FOUND = 404
const HTTP_SERVER_ERROR = 500
const HTTP_BAD_GATEWAY = 502
const HTTP_BAD_REQUEST = 400

const makePostgrestError = ({
  overrides = {}
}: {
  overrides?: Partial<IPostgrestErrorLike>
} = {}): IPostgrestErrorLike => ({
  code: 'PGRST000',
  details: null,
  hint: null,
  message: 'postgrest failure',
  ...overrides
})

describe('mapSupabaseError', () => {
  test('maps a 403 Postgrest error to FORBIDDEN', () => {
    expect(
      mapSupabaseError.mapError({
        error: makePostgrestError({
          overrides: { status: HTTP_FORBIDDEN }
        })
      })
    ).toBe(SERVICE_ERROR_CODE.FORBIDDEN)
  })

  test('maps a 404 Postgrest error to NOT_FOUND', () => {
    expect(
      mapSupabaseError.mapError({
        error: makePostgrestError({
          overrides: { status: HTTP_NOT_FOUND }
        })
      })
    ).toBe(SERVICE_ERROR_CODE.NOT_FOUND)
  })

  test('maps a 500 Postgrest error to SERVER_ERROR', () => {
    expect(
      mapSupabaseError.mapError({
        error: makePostgrestError({
          overrides: { status: HTTP_SERVER_ERROR }
        })
      })
    ).toBe(SERVICE_ERROR_CODE.SERVER_ERROR)
  })

  test('maps any 5xx Postgrest error to SERVER_ERROR', () => {
    expect(
      mapSupabaseError.mapError({
        error: makePostgrestError({
          overrides: { status: HTTP_BAD_GATEWAY }
        })
      })
    ).toBe(SERVICE_ERROR_CODE.SERVER_ERROR)
  })

  test('maps an unrecognised 4xx Postgrest error to UNKNOWN', () => {
    expect(
      mapSupabaseError.mapError({
        error: makePostgrestError({
          overrides: { status: HTTP_BAD_REQUEST }
        })
      })
    ).toBe(SERVICE_ERROR_CODE.UNKNOWN)
  })

  test('maps a Postgrest error without a status to UNKNOWN', () => {
    expect(
      mapSupabaseError.mapError({ error: makePostgrestError() })
    ).toBe(SERVICE_ERROR_CODE.UNKNOWN)
  })

  test('returns null for a plain Error', () => {
    expect(
      mapSupabaseError.mapError({ error: new Error('plain') })
    ).toBeNull()
  })

  test('returns null for a string', () => {
    expect(mapSupabaseError.mapError({ error: 'boom' })).toBeNull()
  })

  test('returns null for null', () => {
    expect(mapSupabaseError.mapError({ error: null })).toBeNull()
  })
})
