// ---------------------------------------------------------------------------
// patch-paths — the files a patch in the `*** Begin Patch` format writes,
// the format of Codex's apply_patch tool and of OpenCode's patch tool: one
// path per `Add File`, `Delete File` and `Update File` header, and the
// target of each `Move to`.
//
// A header is read with the space around it trimmed, as Codex's lenient
// parser reads one, so a header indented by a model still counts. That
// over-reads in one case: a context line of an update hunk whose own text
// is a header, read as a file the patch writes. An extra path only makes
// the guard look at one more file; a missed one would let a write through.
// A header that names no file gives an empty path, which `decide` refuses
// to read.
// ---------------------------------------------------------------------------

import { HEADER, LINE_BREAK, NEXT_LINE } from './patch-paths.constant.mjs'

// The text without the space around it. Never a pattern that ends in `$`: one
// reads a long run of spaces again from each of them, past the hook's timeout.
const bare = ({ text }) => {
  const spaced = text.replaceAll(NEXT_LINE, ' ')
  const start = spaced.length - spaced.trimStart().length
  return text.slice(start, Math.max(start, spaced.trimEnd().length))
}

/** The paths the patch `text` writes, each once, as its headers name them. */
export const patchPaths = ({ text }) => {
  const named = text
    .split(LINE_BREAK)
    .map((line) => HEADER.exec(bare({ text: line }))?.groups.path)
    .filter((path) => path !== undefined)
    .map((path) => bare({ text: path }))
  return Array.from(new Set(named))
}
