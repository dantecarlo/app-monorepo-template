// A header of the `*** Begin Patch` format that names a file. The path is the
// rest of the line, a line separator of Unicode's or a lone CR included.
export const HEADER =
  /^\*\*\* (?:Add File|Delete File|Update File|Move to):(?<path>.*)$/su

export const LINE_BREAK = /\r?\n/u

// Rust, which Codex reads a patch with, trims this character, and JavaScript
// does not.
export const NEXT_LINE = '\u0085'
