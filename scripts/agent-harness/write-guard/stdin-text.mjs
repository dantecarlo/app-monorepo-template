// ---------------------------------------------------------------------------
// stdin-text — what a Bash command reads from stdin, as far as its own source
// says: a here-doc, a here-string, or what `cat`, `echo` or `printf` feeds
// it through a pipe.
//
// Every here-doc and here-string of the command is read, whatever descriptor
// it feeds. Bash applies the last one of stdin, so reading only the first
// would judge a text the program never sees; one too many only makes the
// guard look at more. Each is a text of its own, for a reader to judge alone:
// joined, one the program never reads could open a quote or a here-doc that
// turns the one it does read into data.
//
// `settled` says that the texts are what the program reads, character by
// character: the shell expands nothing in them, no other descriptor or file
// feeds it, and the program that prints them rewrites nothing. A reader that
// looks for one line among others, as a patch's is, needs that: an expansion
// can add a line the source does not show.
// ---------------------------------------------------------------------------

import {
  CAT,
  ECHO_OPTION,
  EXPANDS,
  EXPANDS_BARE,
  FILE_REDIRECT,
  HERE_STRING,
  OPEN_REDIRECT,
  PRINTERS,
  STDIN_OPERAND,
  UNREAD
} from './stdin-text.constant.mjs'

// A word without its quotes when the shell expands nothing in it, and as it
// is typed otherwise.
const wordText = ({ word }) => {
  const settled = word.parts.every(
    ({ lit, quoted }) =>
      lit !== undefined && (quoted || !EXPANDS_BARE.test(lit))
  )
  return {
    settled,
    text: settled ? word.parts.map(({ lit }) => lit).join('') : word.raw
  }
}

/** Whether the shell expands nothing in `word`, so its source shows it whole. */
export const isWhole = ({ word }) => wordText({ word }).settled

const heredocText = ({ heredoc }) => ({
  settled: !heredoc.expand || !EXPANDS.test(heredoc.body),
  text: heredoc.body
})

const redirectText = ({ redirect }) => {
  const { heredoc, op, target } = redirect
  if (heredoc) return heredocText({ heredoc })
  return op === HERE_STRING ? wordText({ word: target }) : undefined
}

// Whether a descriptor or a file takes the place of what the source holds.
const isReplaced = ({ redirects }) =>
  redirects.some(
    ({ op, reads }) =>
      op === FILE_REDIRECT || op === OPEN_REDIRECT || reads === true
  )

// What the here-docs and here-strings of `redirects` hold, or undefined.
const heldTexts = ({ redirects }) => {
  const held = redirects
    .map((redirect) => redirectText({ redirect }))
    .filter((text) => text !== undefined)
  if (held.length === 0) return undefined
  return {
    settled:
      held.every(({ settled }) => settled) && !isReplaced({ redirects }),
    texts: held.map(({ text }) => text)
  }
}

// What `cat` prints: what it is fed, and beside it any file it names. With
// nothing fed, the names stand for the files, which the guard does not read.
const catTexts = ({ redirects, words }) => {
  const held = heldTexts({ redirects })
  if (held === undefined) {
    return {
      settled: false,
      texts: [words.map(({ raw }) => raw).join(' ')]
    }
  }
  const alone = words.every(({ raw }) => raw === STDIN_OPERAND)
  return { settled: held.settled && alone, texts: held.texts }
}

const printedTexts = ({ program, words }) => {
  const first = words.findIndex(({ raw }) => !ECHO_OPTION.test(raw))
  const printed = (first < 0 ? [] : words.slice(first)).map((word) =>
    wordText({ word })
  )
  const text = printed.map((word) => word.text).join(' ')
  const settled =
    printed.every((word) => word.settled) && !PRINTERS[program].test(text)
  // What the program rewrites is not known, so the words as typed are a text
  // too: they show a file name the escapes or the format would hide.
  const typed = words.map(({ raw }) => raw).join(' ')
  return { settled, texts: settled ? [text] : [text, typed] }
}

// What a group or a subshell prints: the texts of each command in it, never
// settled, since one may print nothing or what the guard cannot read.
const groupTexts = ({ script }) => ({
  settled: false,
  texts: script.flatMap((item) => producedTexts({ producer: item }).texts)
})

const producedTexts = ({ producer }) => {
  if (producer.script) return groupTexts({ script: producer.script })
  const [head, ...words] = producer.words
  const program = head?.raw ?? ''
  if (program === CAT) {
    return catTexts({ redirects: producer.redirects, words })
  }
  return Object.hasOwn(PRINTERS, program)
    ? printedTexts({ program, words })
    : UNREAD
}

/**
 * What `command` reads from stdin, `producer` being the command before its
 * pipe: `{ settled, texts }`, with no text when the producer prints what the
 * guard cannot read, and undefined when nothing feeds it or a file does.
 */
export const stdinTexts = ({ command, producer }) => {
  const { redirects } = command
  const held = heldTexts({ redirects })
  if (held !== undefined) return held
  if (redirects.some(({ op }) => op === FILE_REDIRECT) || !producer) {
    return undefined
  }
  const { settled, texts } = producedTexts({ producer })
  return { settled: settled && !isReplaced({ redirects }), texts }
}
