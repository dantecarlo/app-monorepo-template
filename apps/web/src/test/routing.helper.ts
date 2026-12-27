import { vi } from 'vitest'

import type { IAppRouter } from '@/lib/routing'
import type { ICreateRoutingDoubleParams } from '@/test/routing.type'

/**
 * The module a test hands to vi.mock('@/lib/routing'): its useAppRouter
 * returns a router whose methods are the given spies, and a spy for each
 * method left out.
 *
 *   vi.mock('@/lib/routing', async () =>
 *     (await import('@/test/routing.helper')).createRoutingDouble({
 *       router: { refresh }
 *     })
 *   )
 */
export const createRoutingDouble = ({
  router = {}
}: ICreateRoutingDoubleParams = {}) => ({
  useAppRouter: (): IAppRouter => ({
    push: vi.fn(),
    refresh: vi.fn(),
    replace: vi.fn(),
    ...router
  })
})
