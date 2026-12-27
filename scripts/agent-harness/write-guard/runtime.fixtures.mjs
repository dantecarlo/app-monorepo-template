// ---------------------------------------------------------------------------
// runtime.fixtures — the recorded Codex and OpenCode events
// (runtime.constant.mjs), read at a checkout of the caller's choice.
// ---------------------------------------------------------------------------

import { RECORDED_CWD } from './runtime.constant.mjs'
export { CODEX, OPENCODE, RECORDED_CWD } from './runtime.constant.mjs'

const readAt = ({ root, value }) => {
  if (typeof value === 'string') return value.replaceAll(RECORDED_CWD, root)
  if (Array.isArray(value)) return value.map((item) => readAt({ root, value: item }))
  return value !== null && typeof value === 'object'
    ? Object.fromEntries(
        Object.entries(value).map(([key, field]) => [
          key,
          readAt({ root, value: field })
        ])
      )
    : value
}

/** `value` with every RECORDED_CWD in its strings read as `root`. */
export const atCheckout = ({ root, value }) =>
  readAt({ root: root.replaceAll('\\', '/'), value })
