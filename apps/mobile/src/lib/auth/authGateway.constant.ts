import type { IAuthGateway } from '@app/core'

// region supabase
import { authGateway as supabaseAuthGateway } from '@/lib/supabase/authGateway.adapter'
// endregion supabase

// The gateway of each backend capability the project keeps, each in that
// capability's region (docs/manifest.md § Regions): its prune drops the
// entry with its import, and with no entry left the app signs no one in.
export const BACKEND_GATEWAYS: readonly IAuthGateway[] = [
  // A backend capability lists its gateway below, in a region of its own.
  // region supabase
  supabaseAuthGateway
  // endregion supabase
]
