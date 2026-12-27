// ---------------------------------------------------------------------------
// stdin-text — what a Bash command reads from stdin, as far as its own source
// says: a here-doc, a here-string, or what `cat`, `echo` or `printf` feeds
// it through a pipe.
//
// Every here-doc and here-string of the command is read, whatever descriptor
// it feeds. Bash applies the last one of stdin, so reading only the first
// would judge a text the program never sees; one too many only makes the
// guard look at more.
//
// `settled` says that the text is what the program reads, character by
// character: the shell expands nothing in it, no file is read beside it, and
// the program that prints it rewrites none of it. A reader that looks for
// one line among others, as a patch's is, needs that: an expansion can add a
// line the source does not show.
// ---------------------------------------------------------------------------

import {
  CAT,
  ECHO_OPTION,
  EXPANDS,
  EXPANDS_BARE,
  FILE_REDIRECTS,
  HERE_STRING,
  PRINTERS,
  STDIN_OPERAND,
  UNREAD
} from './stdin-text.constant.mjs'

const joined = ({ separator, texts }) => ({
  settled: texts.every(({ settled }) => settled),
  text: texts.map(({ text }) => text).join(separator)
})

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

const heredocText = ({ heredoc }) => ({
  settled: !heredoc.expand || !EXPANDS.test(heredoc.body),
  text: heredoc.body
})

const redirectText = ({ redirect }) => {
  const { heredoc, op, target } = redirect
  if (heredoc) return heredocText({ heredoc })
  return op === HERE_STRING ? wordText({ word: target }) : undefined
}

const readsFile = ({ redirects }) =>
  redirects.some(({ op }) => FILE_REDIRECTS.includes(op))

// What the here-docs and here-strings of `redirects` hold, or undefined.
const heldText = ({ redirects }) => {
  const texts = redirects
    .map((redirect) => redirectText({ redirect }))
    .filter((text) => text !== undefined)
  if (texts.length === 0) return undefined
  const { settled, text } = joined({ separator: '\n', texts })
  return { settled: settled && !readsFile({ redirects }), text }
}

// What `cat` prints: what it is fed, and beside it any file it names. With
// nothing fed, the names stand for the files, which the guard does not read.
const catText = ({ redirects, words }) => {
  const held = heldText({ redirects })
  if (held === undefined) {
    return { settled: false, text: words.map(({ raw }) => raw).join(' ') }
  }
  const alone = words.every(({ raw }) => raw === STDIN_OPERAND)
  return { settled: held.settled && alone, text: held.text }
}

const printedText = ({ program, words }) => {
  const first = words.findIndex(({ raw }) => !ECHO_OPTION.test(raw))
  const printed = first < 0 ? [] : words.slice(first)
  const { settled, text } = joined({
    separator: ' ',
    texts: printed.map((word) => wordText({ word }))
  })
  return { settled: settled && !PRINTERS[program].test(text), text }
}

const producedText = ({ producer }) => {
  const [head, ...words] = producer.words
  const program = head?.raw ?? ''
  if (program === CAT) return catText({ redirects: producer.redirects, words })
  return Object.hasOwn(PRINTERS, program)
    ? printedText({ program, words })
    : UNREAD
}

/**
 * What `command` reads from stdin, `producer` being the command before its
 * pipe: `{ settled, text }`, with `text` null when the producer prints what
 * the guard cannot read, and undefined when nothing feeds it or a file does.
 */
export const stdinText = ({ command, producer }) => {
  const { redirects } = command
  const held = heldText({ redirects })
  if (held !== undefined) return held
  if (readsFile({ redirects }) || !producer) return undefined
  return producedText({ producer })
}
