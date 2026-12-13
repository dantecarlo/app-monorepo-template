import { describe, expect, test, vi } from 'vitest'

import { AppError } from '@/errors/AppError.helper'
import { buildServiceError } from '@/errors/buildServiceError.helper'
import type { IServiceErrorMapper } from '@/errors/IServiceErrorMapper.type'
import {
  SERVICE_ERROR_CODE_ENUM,
  SERVICE_ERROR_MESSAGE_KEY_BY_CODE
} from '@/errors/serviceError.constant'

describe('buildServiceError', () => {
  test('passes an existing AppError through unchanged', () => {
    const original = new AppError({
      code: SERVICE_ERROR_CODE_ENUM.FORBIDDEN,
      messageKey: 'helper.error.forbidden'
    })

    const result = buildServiceError({ error: original })

    expect(result).toBe(original)
  })

  test('maps an unknown thrown value to UNKNOWN', () => {
    const result = buildServiceError({ error: 'boom' })

    expect(result.code).toBe(SERVICE_ERROR_CODE_ENUM.UNKNOWN)
    expect(result.messageKey).toBe('helper.error.generic')
  })

  test('maps a plain Error to UNKNOWN', () => {
    const result = buildServiceError({ error: new Error('plain') })

    expect(result.code).toBe(SERVICE_ERROR_CODE_ENUM.UNKNOWN)
  })

  test('always returns an AppError instance', () => {
    expect(buildServiceError({ error: null })).toBeInstanceOf(AppError)
  })

  test('exposes a message key for every service error code', () => {
    Object.values(SERVICE_ERROR_CODE_ENUM).forEach((code) => {
      expect(SERVICE_ERROR_MESSAGE_KEY_BY_CODE[code]).toBeTruthy()
    })
  })

  test('delegates to the injected mapper when provided', () => {
    const mapper: IServiceErrorMapper = {
      mapError: vi.fn().mockReturnValue(SERVICE_ERROR_CODE_ENUM.FORBIDDEN)
    }

    const result = buildServiceError({ error: new Error('any'), mapper })

    expect(mapper.mapError).toHaveBeenCalledWith({
      error: expect.any(Error)
    })
    expect(result.code).toBe(SERVICE_ERROR_CODE_ENUM.FORBIDDEN)
    expect(result.messageKey).toBe('helper.error.forbidden')
  })

  test('falls back to UNKNOWN when the mapper returns null', () => {
    const mapper: IServiceErrorMapper = {
      mapError: vi.fn().mockReturnValue(null)
    }

    const result = buildServiceError({ error: new Error('any'), mapper })

    expect(result.code).toBe(SERVICE_ERROR_CODE_ENUM.UNKNOWN)
  })

  test('uses the mapper-returned code to look up the message key', () => {
    const mapper: IServiceErrorMapper = {
      mapError: vi.fn().mockReturnValue(SERVICE_ERROR_CODE_ENUM.NOT_FOUND)
    }

    const result = buildServiceError({ error: {}, mapper })

    expect(result.messageKey).toBe('helper.error.notFound')
  })

  test('attaches the raw error as cause when the mapper maps it', () => {
    const raw = new Error('provider error')
    const mapper: IServiceErrorMapper = {
      mapError: vi
        .fn()
        .mockReturnValue(SERVICE_ERROR_CODE_ENUM.SERVER_ERROR)
    }

    const result = buildServiceError({ error: raw, mapper })

    expect((result as unknown as { cause: unknown }).cause).toBe(raw)
  })
})
