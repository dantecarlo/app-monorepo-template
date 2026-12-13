import type { IAuthGateway } from '@app/core'

import { BACKEND_GATEWAYS } from '@/lib/auth/authGateway.constant'
import { createNoopAuthGateway } from '@/lib/auth/noopAuthGateway.helper'

/**
 * The app's one auth gateway (`IAuthGateway` from @app/core), which the root
 * layout hands the auth provider: the first backend's, or the no-op one.
 */
export const authGateway: IAuthGateway =
  BACKEND_GATEWAYS.at(0) ?? createNoopAuthGateway()
