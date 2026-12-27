// ---------------------------------------------------------------------------
// engine — the write guard's verdict on the calls one tool call stands for,
// read from the checkout at `ownRoot`: its policy and agent context
// (policy.mjs) and the live host (paths.mjs), each call judged by `decide`
// before the one deadline they share, and the strongest verdict kept
// (runtime-calls.mjs). Claude Code's adapter
// hands it one call; Codex's and OpenCode's hand it every file a patch
// names. The Claude Code and OpenCode adapters import it inside their own
// failure path, so a module that fails to load here still gets their crash
// verdict; Codex's command exits 2, a refusal, when it cannot load.
// ---------------------------------------------------------------------------

import { decide, forOneCall } from './decide.mjs'
import { liveHost } from './paths.mjs'
import { loadGuardFiles } from './policy.mjs'
import { strongest } from './runtime-calls.mjs'

/** The strongest verdict on `calls`, or undefined. */
export const judgeCalls = ({
  calls,
  ownRoot,
  host = liveHost({ ownRoot })
}) => {
  const files = loadGuardFiles({ root: ownRoot })
  const shared = forOneCall({ host })
  return strongest({
    verdicts: calls.map((payload) => decide({ ...files, host: shared, payload }))
  })
}
