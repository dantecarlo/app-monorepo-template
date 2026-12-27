// A header of the `*** Begin Patch` format that names a file.
export const HEADER =
  /^\*\*\* (?:Add File|Delete File|Update File|Move to):(?<path>.*)$/u

export const LINE_BREAK = /\r?\n/u

// The space a header may carry around it. Rust, which Codex reads a patch
// with, trims U+0085 too, which JavaScript's own trim keeps.
export const AROUND = /^[\s\u0085]+|[\s\u0085]+$/gu
