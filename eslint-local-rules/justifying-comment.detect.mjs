// ---------------------------------------------------------------------------
// justifying-comment.detect — decides whether a comment carries one of the
// justification phrasings, shared by the ESLint rule and its test suite.
//
// This set is narrow on purpose. The broad phrasings listed as the grep tell in
// code-standards §1.2 ("rather than", "instead of", "on purpose", …) were
// measured upstream across 2421 files and produced hundreds of false positives:
// legitimate behavior descriptions and constraint statements carry them. So
// §1.2 has two halves — the broad tell stays a review aid, and only the
// patterns below fail the build.
//
// The phrases are spelled ONLY in the list, never in the prose here: the rule
// reads comment tokens and would report this file.
// ---------------------------------------------------------------------------

import { JUSTIFYING_PHRASES } from './justifying-comment.constant.mjs'
export { JUSTIFYING_PHRASES } from './justifying-comment.constant.mjs'

export const findJustifyingPhrase = ({ text }) =>
  JUSTIFYING_PHRASES.find(({ pattern }) => pattern.test(text)) ?? null
