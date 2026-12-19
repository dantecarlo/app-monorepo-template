// ---------------------------------------------------------------------------
// forms — the option one simple command passes that forces or skips a
// check, read from its words (the program first, with any assignments
// before it), for the LAW "A check is never forced or skipped" (AGENTS.md):
//
//   - a long form on any tool, case-insensitive, with one dash or two:
//     `--force`, `--force-with-lease`, every `--force-*`, `-Force`, with or
//     without a value (`--force=x`, `-Force:$true`), and `--no-verify`. An
//     explicit off, `=false` or `:$false`, forces nothing. A prefix git
//     and getopt read as the option itself, from `--fo` and `--no-v` up
//     (`--forc`, `--no-verif`), and in PowerShell from `-Fo` up, which is
//     how PowerShell binds an abbreviated parameter;
//   - `taskkill /F` (`-F`, and the `//F` Git Bash needs), any case;
//   - git's short options that force or skip, by the letters each
//     subcommand of GIT_SHORT gives that meaning (`commit -n` is
//     `--no-verify`), in a cluster too (`-xfd`), and
//     `git switch --discard-changes`. A letter that takes a value ends its
//     cluster and takes the next word, so `git tag -mfix` and
//     `git tag -F notes.txt` pass; `--` ends git's options;
//   - a git setting that moves the hooks away: `core.hooksPath` through
//     `git -c` or `--config-env` on any subcommand, and every write form
//     of `git config` (a value, `--add`, `--replace-all`, `--unset`,
//     `set`, `unset`, and removing or renaming the `core` section);
//     reading it passes;
//   - `rm` with an `f` among its short options (`-f`, `-rf`);
//   - `HUSKY=0`, which skips every git hook, only where it sets the
//     environment: an assignment before a command or a wrapper's (`env`,
//     `sudo`), an `export` or `declare` argument, and PowerShell's
//     `$env:HUSKY = 0`, `${env:HUSKY} = 0` and `Set-Item env:HUSKY 0`;
//     PowerShell's .NET call is huskyCallForce's.
//
// A wrapper (`sudo`, `env`, `timeout`, ...) is read through to the command
// it runs, with the write guard's own reader of one. `--` ends the options
// of any program. The words of `rg`, `grep`, `git grep`, `echo`, `printf`,
// `Write-Output`, `Write-Host` and `Select-String` are text, never options,
// and those of `[[`, `[` and `test` the operands of a condition.
//
// The result is { option, program } or undefined.
// ---------------------------------------------------------------------------

import { commandName, unwrap } from '../write-guard/shell.commands.mjs'
import {
  ABBREVIATED,
  ASSIGNMENT,
  CONFIG_ENV,
  CONFIG_KEY_WRITES,
  CONFIG_READS,
  CONFIG_SECTION_WRITES,
  CONFIG_SETTING,
  CONFIG_VALUED,
  CONFIG_VERBS,
  CORE_SECTION,
  DECLARATIONS,
  DOUBLE_DASH,
  END_OF_OPTIONS,
  ENV_ITEM,
  FORWARDING,
  GIT,
  GIT_CONFIG,
  GIT_GLOBAL_VALUED,
  GIT_GREP,
  GIT_SHORT,
  HOOKS_KEY,
  HOOKS_PATH,
  HUSKY_CALL,
  HUSKY_OFF,
  ITEM_SETTERS,
  LANGUAGE,
  LONG_FORCE,
  LONG_OPTION,
  LONG_SKIP,
  NOT_READ,
  OFF_TEXT,
  OFF_VALUE,
  POWERSHELL_HUSKY_OFF,
  PROGRAM_SHORT,
  SET_VARIABLE,
  SHORT_CLUSTER,
  SINGLE_DASH,
  TASKKILL,
  TASKKILL_FORCE
} from './forms.constant.mjs'
export { LANGUAGE } from './forms.constant.mjs'

const isOff = ({ value }) => value !== undefined && OFF_VALUE.test(value)

const isAbbreviated = ({ language, word }) => {
  const match = LONG_OPTION.exec(word)
  if (match === null || isOff({ value: match.groups.value })) return false
  const { dashes, name } = match.groups
  const lower = name.toLowerCase()
  return ABBREVIATED.some(
    (option) =>
      (dashes === DOUBLE_DASH ||
        (dashes === SINGLE_DASH &&
          option.oneDash &&
          language === LANGUAGE.powershell)) &&
      lower.length >= option.from.length &&
      option.name.startsWith(lower)
  )
}

const isLongForce = ({ language, word }) => {
  if (LONG_SKIP.test(word)) return true
  const match = LONG_FORCE.exec(word)
  if (match !== null) return !isOff({ value: match.groups?.value })
  return isAbbreviated({ language, word })
}

// The options of `args`: every word before a `--` that ends them. A runner
// that forwards (`pnpm run x -- --force`, `npx -- git push --force`) hands
// the words after its first `--` to the script or the command it runs, as
// options, so only a second `--` ends them.
const optionsOf = ({ args, name }) => {
  const first = args.indexOf(END_OF_OPTIONS)
  const words =
    FORWARDING.has(name) && first >= 0 ? args.toSpliced(first, 1) : args
  const end = words.indexOf(END_OF_OPTIONS)
  return end < 0 ? words : words.slice(0, end)
}

const longForce = ({ args, language, name }) =>
  optionsOf({ args, name }).find((word) => isLongForce({ language, word }))

const withoutAssignments = ({ words }) => {
  const start = words.findIndex((word) => !ASSIGNMENT.test(word))
  return start < 0 ? [] : words.slice(start)
}

/**
 * The command the `words` of one simple command run, past the assignments
 * and wrappers before it, and `at`, the index where it starts.
 */
export const commandOf = ({ words }) => {
  const command = unwrap({
    args: withoutAssignments({ words }).map((text) => ({ text }))
  }).map(({ text }) => text)
  return { at: words.length - command.length, command }
}

// The assignments that set the environment of the command `words` run:
// those before it or a wrapper (`env`), and the arguments of `export`.
const environmentOf = ({ at, command, words }) => {
  const declared =
    command.length > 0 &&
    DECLARATIONS.has(commandName({ arg: { text: command[0] } }))
      ? command.slice(1)
      : []
  return [...words.slice(0, at), ...declared].filter((word) =>
    ASSIGNMENT.test(word)
  )
}

// Whether a PowerShell statement sets HUSKY=0: `$env:HUSKY = 0`, or an
// item cmdlet on `env:HUSKY` with the value 0.
const powershellSkipsHooks = ({ args, name, words }) =>
  POWERSHELL_HUSKY_OFF.test(words.join('')) ||
  (ITEM_SETTERS.has(name) &&
    args.some((word) => ENV_ITEM.test(word)) &&
    args.includes(OFF_TEXT))

// What one short cluster says: `force` when a forcing letter comes before
// any letter that takes a value, and `takesNext` when it ends on one.
const readCluster = ({ table, word }) => {
  const letters = word.slice(1)
  const valued = table.valued ?? ''
  const characters = [...letters]
  const at = characters.findIndex(
    (letter) => table.force.includes(letter) || valued.includes(letter)
  )
  if (at === -1) return { force: false, takesNext: false }
  if (table.force.includes(characters[at])) return { force: true }
  return { force: false, takesNext: at === letters.length - 1 }
}

// The option of `table` that forces among `args`, or undefined. A word an
// option takes as its value is skipped, and `--` ends the options.
const subcommandForce = ({ args, table }) =>
  args.reduce(
    (state, word) => {
      if (state.done) return state
      if (state.skip) return { ...state, skip: false }
      if (word === END_OF_OPTIONS) return { ...state, done: true }
      if ((table.long ?? []).includes(word)) {
        return { done: true, found: word, skip: false }
      }
      if ((table.longValued ?? []).includes(word)) {
        return { ...state, skip: true }
      }
      if (!SHORT_CLUSTER.test(word)) return state
      const cluster = readCluster({ table, word })
      if (cluster.force) return { done: true, found: word, skip: false }
      return { ...state, skip: cluster.takesNext }
    },
    { done: false, found: undefined, skip: false }
  ).found

// A global option that points `core.hooksPath` elsewhere, as typed.
const hooksSetting = ({ value, word }) => {
  if (word === CONFIG_SETTING || word === CONFIG_ENV) {
    return HOOKS_PATH.test(value ?? '') ? `${word} ${value}` : undefined
  }
  return word.startsWith(`${CONFIG_ENV}=`) &&
    HOOKS_PATH.test(word.slice(CONFIG_ENV.length + 1))
    ? word
    : undefined
}

// git's subcommand, past its own options, the words after it, and `hooks`,
// a global option among them that moves the hooks away.
const gitSubcommand = ({ args }) => {
  const read = args.reduce(
    (state, word, at) => {
      if (state.done) return state
      if (state.skip) return { ...state, skip: false }
      const hooks =
        state.hooks ?? hooksSetting({ value: args[at + 1], word })
      if (GIT_GLOBAL_VALUED.has(word)) return { ...state, hooks, skip: true }
      if (word.startsWith('-')) return { ...state, hooks }
      return {
        done: true,
        hooks,
        rest: args.slice(at + 1),
        skip: false,
        subcommand: word
      }
    },
    { done: false, hooks: undefined, rest: [], skip: false, subcommand: undefined }
  )
  return { hooks: read.hooks, rest: read.rest, subcommand: read.subcommand }
}

// The key or section a `git config` call writes that holds
// `core.hooksPath`, as typed, or undefined when it only reads.
const configHooks = ({ args }) => {
  // The options and the operands, a valued option's value skipped.
  const { operands, options } = args.reduce(
    (state, word) => {
      if (state.skip) return { ...state, skip: false }
      if (CONFIG_VALUED.has(word)) return { ...state, skip: true }
      return word.startsWith('-')
        ? { ...state, options: [...state.options, word] }
        : { ...state, operands: [...state.operands, word] }
    },
    { operands: [], options: [], skip: false }
  )
  const verb = CONFIG_VERBS.has(operands[0]) ? operands[0] : undefined
  const named = verb === undefined ? operands : operands.slice(1)
  const verbs = [...options, ...(verb === undefined ? [] : [verb])]
  if (verbs.some((word) => CONFIG_READS.has(word))) return undefined
  if (verbs.some((word) => CONFIG_SECTION_WRITES.has(word))) {
    return CORE_SECTION.test(named[0] ?? '') ? named[0] : undefined
  }
  const writes =
    verbs.some((word) => CONFIG_KEY_WRITES.has(word)) || named.length > 1
  return writes && HOOKS_KEY.test(named[0] ?? '') ? named[0] : undefined
}

const programOf = ({ args, name }) => {
  if (name !== GIT) return name
  const { subcommand } = gitSubcommand({ args })
  return subcommand === undefined ? name : `${GIT} ${subcommand}`
}

/** The name a reason gives the command `words` run (`git push`, `npm`). */
export const programLabel = ({ words }) => {
  const { command } = commandOf({ words })
  if (command.length === 0) return words[0] ?? ''
  return programOf({
    args: command.slice(1),
    name: commandName({ arg: { text: command[0] } })
  })
}

// What git itself is told that forces, skips or moves the hooks away.
const gitForce = ({ args }) => {
  const found = gitSubcommand({ args })
  const program = programOf({ args, name: GIT })
  if (found.hooks !== undefined) return { option: found.hooks, program }
  if (found.subcommand === GIT_CONFIG) {
    const key = configHooks({ args: found.rest })
    return key === undefined ? undefined : { option: key, program }
  }
  if (found.subcommand === GIT_GREP) return { text: true }
  const table = GIT_SHORT[found.subcommand ?? '']
  if (table === undefined) return undefined
  const option = subcommandForce({ args: found.rest, table })
  return option === undefined ? undefined : { option, program }
}

/**
 * The option the command `words` pass that forces or skips, or undefined;
 * `language` is the one they were read in.
 */
export const forceOf = ({ language = LANGUAGE.bash, words }) => {
  const { at, command } = commandOf({ words })
  const environment = environmentOf({ at, command, words })
  const [program, ...args] = command
  if (program === undefined) {
    return environment.includes(HUSKY_OFF)
      ? { option: HUSKY_OFF, program: words[0] }
      : undefined
  }
  const name = commandName({ arg: { text: program } })
  const label = () => programOf({ args, name })
  if (
    environment.includes(HUSKY_OFF) ||
    (language === LANGUAGE.powershell &&
      powershellSkipsHooks({ args, name, words: command }))
  ) {
    return { option: HUSKY_OFF, program: label() }
  }
  if (NOT_READ.has(name)) return undefined
  if (Object.hasOwn(PROGRAM_SHORT, name)) {
    const option = subcommandForce({ args, table: PROGRAM_SHORT[name] })
    if (option !== undefined) return { option, program: name }
  }
  if (name === GIT) {
    const found = gitForce({ args })
    if (found?.text) return undefined
    if (found !== undefined) return found
  }
  if (name === TASKKILL) {
    const option = args.find((word) => TASKKILL_FORCE.test(word))
    if (option !== undefined) return { option, program: TASKKILL }
  }
  const option = longForce({ args, language, name })
  return option === undefined ? undefined : { option, program: label() }
}

/**
 * The HUSKY=0 a PowerShell .NET call sets: `call`, the statement that
 * ends on `[Environment]::SetEnvironmentVariable`, and `args`, the words
 * of the parenthesis after it (`'HUSKY','0'`). Undefined for any other.
 */
export const huskyCallForce = ({ args, call }) => {
  const method = call.at(-1) ?? ''
  return SET_VARIABLE.test(method) && HUSKY_CALL.test(args.join(''))
    ? {
        option: HUSKY_OFF,
        program: commandName({ arg: { text: method } })
      }
    : undefined
}
