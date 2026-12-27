// ---------------------------------------------------------------------------
// inner — the commands a wrapper runs inside one simple command, for the
// no-force hook to judge as it judges the outer one, and the words the
// wrapper keeps as its own, which forms.mjs reads for its own options:
//
//   - `eval` and an inner shell's `-c` text (`sh`, `dash`, `zsh`, `bash -lc`),
//     read as Bash;
//   - PowerShell's `-Command` (`-c`, any prefix), the rest of its words, and
//     `-EncodedCommand` (`-e`, `-ec`), decoded; `powershell` with no
//     parameter before its words runs them as a command too; and
//     `Invoke-Expression` (`iex`), read as PowerShell;
//   - the command `find -exec`, `fd -x` and `xargs` run, read as words;
//   - the text `trap` runs on a signal (`trap 'rm -rf x' EXIT`), read as
//     Bash; `trap -` and `trap ''` run none.
//
// The shells and their `-c`, and the readers of find, fd and xargs, are the
// write guard's own (shell.programs.mjs, shell.commands.mjs), so both hooks
// read a wrapper the same way. A here-doc or a pipe fed to a shell is
// command.mjs's, since it needs the parsed command.
//
// The result is { inner, own }: `inner` a list of { language, text } or
// { words }, and `own` the words left to the wrapper.
// ---------------------------------------------------------------------------

import {
  commandName,
  fdCommand,
  findExecs,
  xargsCommand
} from '../write-guard/shell.commands.mjs'
import { COMMAND_FLAG, SHELLS } from '../write-guard/shell.programs.mjs'
import { commandOf, LANGUAGE } from './forms.mjs'
import {
  BASE64,
  COMMAND_PARAMETER,
  ENCODED_ALIASES,
  ENCODED_PARAMETER,
  END_OF_OPTIONS,
  EVAL,
  EXPRESSIONS,
  FD,
  FILE_PARAMETER,
  FIND,
  PARAMETER,
  POWERSHELLS,
  POWERSHELL_VALUED,
  PREFIX_FROM,
  SPACE,
  TRAP,
  TRAP_RESET,
  UTF16,
  WINDOWS_POWERSHELL,
  XARGS
} from './inner.constant.mjs'

const none = ({ words }) => ({ inner: [], own: words })

const texted = ({ words }) => words.map((text) => ({ text }))

const untexted = ({ args }) => args.map(({ text }) => text)

const parameterOf = ({ word }) =>
  PARAMETER.exec(word)?.groups.name.toLowerCase()

const isParameter = ({ name, parameter }) =>
  name !== undefined &&
  name.length >= PREFIX_FROM[parameter] &&
  parameter.startsWith(name)

const decoded = ({ text }) => Buffer.from(text, BASE64).toString(UTF16)

// The command a powershell or pwsh call runs, among its `rest`: the index
// of the word that ends its own words and the command's text.
// What the word at `at` decides: `{ done, command }` when the walk ends there,
// `{ skip: true }` when the next word is its value, `{}` to go on.
const readParameter = ({ at, name, rest }) => {
  const parameter = parameterOf({ word: rest[at] })
  if (isParameter({ name: parameter, parameter: FILE_PARAMETER })) {
    return { command: undefined, done: true }
  }
  if (isParameter({ name: parameter, parameter: COMMAND_PARAMETER })) {
    return {
      command: { end: at + 1, text: rest.slice(at + 1).join(SPACE) },
      done: true
    }
  }
  if (
    ENCODED_ALIASES.has(parameter) ||
    isParameter({ name: parameter, parameter: ENCODED_PARAMETER })
  ) {
    return {
      command:
        rest[at + 1] === undefined
          ? undefined
          : { end: at + 1, text: decoded({ text: rest[at + 1] }) },
      done: true
    }
  }
  if (POWERSHELL_VALUED.has(parameter)) return { skip: true }
  if (parameter !== undefined) return {}
  // powershell.exe runs its words as a command; pwsh runs a file.
  return {
    command:
      name === WINDOWS_POWERSHELL
        ? { end: at, text: rest.slice(at).join(SPACE) }
        : undefined,
    done: true
  }
}

const powershellCommand = ({ name, rest }) =>
  rest.reduce(
    (state, _word, at) => {
      if (state.done) return state
      if (state.skip) return { ...state, skip: false }
      const read = readParameter({ at, name, rest })
      return read.done
        ? { command: read.command, done: true, skip: false }
        : { ...state, skip: read.skip === true }
    },
    { command: undefined, done: false, skip: false }
  ).command

// The pieces of a wrapper's words: those it keeps, by index in `words`,
// and the commands it runs.
const split = ({ inner, keep, words }) => ({
  inner,
  own: words.filter((_, at) => keep({ at }))
})

/** The commands the simple command `words` runs inside it. */
export const innerOf = ({ words }) => {
  const { at, command } = commandOf({ words })
  if (command.length === 0) return none({ words })
  const name = commandName({ arg: { text: command[0] } })
  const rest = command.slice(1)
  const head = at + 1
  const upTo = ({ end }) => words.slice(0, head + end)
  if (name === EVAL) {
    return rest.length === 0
      ? none({ words })
      : {
          inner: [{ language: LANGUAGE.bash, text: rest.join(SPACE) }],
          own: upTo({ end: 0 })
        }
  }
  if (EXPRESSIONS.has(name)) {
    const start = isParameter({
      name: parameterOf({ word: rest[0] ?? '' }),
      parameter: COMMAND_PARAMETER
    })
      ? 1
      : 0
    return rest.length === start
      ? none({ words })
      : {
          inner: [
            {
              language: LANGUAGE.powershell,
              text: rest.slice(start).join(SPACE)
            }
          ],
          own: upTo({ end: start })
        }
  }
  if (SHELLS.has(name)) {
    const flag = rest.findIndex((word) => COMMAND_FLAG.test(word))
    return flag < 0 || rest[flag + 1] === undefined
      ? none({ words })
      : {
          inner: [{ language: LANGUAGE.bash, text: rest[flag + 1] }],
          own: upTo({ end: flag + 1 })
        }
  }
  if (POWERSHELLS.has(name)) {
    const found = powershellCommand({ name, rest })
    return found === undefined || found.text === ''
      ? none({ words })
      : {
          inner: [{ language: LANGUAGE.powershell, text: found.text }],
          own: upTo({ end: found.end })
        }
  }
  if (name === TRAP) {
    const start = rest[0] === END_OF_OPTIONS ? 1 : 0
    const text = rest[start]
    return text === undefined ||
      text === '' ||
      text === TRAP_RESET ||
      (start === 0 && text.startsWith('-')) ||
      rest.length === start + 1
      ? none({ words })
      : {
          inner: [{ language: LANGUAGE.bash, text }],
          own: words.filter((_, at) => at !== head + start)
        }
  }
  if (name === FIND) {
    const execs = findExecs({ args: texted({ words: rest }) })
    if (execs.length === 0) return none({ words })
    return split({
      inner: execs.map(({ inner }) => ({ words: untexted({ args: inner }) })),
      keep: ({ at: index }) =>
        !execs.some(
          ({ from, to }) => index > head + from && index < head + to
        ),
      words
    })
  }
  if (name === FD) {
    const exec = fdCommand({ args: texted({ words: rest }) })
    return exec === undefined
      ? none({ words })
      : {
          inner: [{ words: untexted({ args: exec.inner }) }],
          own: upTo({ end: exec.at + 1 })
        }
  }
  if (name === XARGS) {
    const { inner, start } = xargsCommand({ args: texted({ words: rest }) })
    return inner.length === 0
      ? none({ words })
      : {
          inner: [{ words: untexted({ args: inner }) }],
          own: upTo({ end: start })
        }
  }
  return none({ words })
}
