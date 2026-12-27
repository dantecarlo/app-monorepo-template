// ---------------------------------------------------------------------------
// type-placement.detect — which files hold types, and the type file a type
// moves to (harness/lint-rules LINT-08).
// ---------------------------------------------------------------------------

import { TYPE_FILE } from './type-placement.constant.mjs'

const toPosix = ({ path }) => path.replaceAll('\\', '/')

export const isTypeFile = ({ path }) => TYPE_FILE.test(toPosix({ path }))

// `<stem>.type.ts` beside `path`, the stem being the name before its first dot.
export const typeFileFor = ({ path }) =>
  `${toPosix({ path }).split('/').at(-1).split('.')[0]}.type.ts`
