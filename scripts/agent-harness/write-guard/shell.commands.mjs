// ---------------------------------------------------------------------------
// shell.commands — the findings of one simple Bash command, its words
// already expanded: the files it writes (writers*.mjs), each judged as a
// target (target.mjs), and the programs whose writes the guard does not
// read, which a read-only agent is refused and which are opaque for anyone
// else (decide then asks only when the command names a rule path).
//
// A wrapper (`timeout`, `env`, `sudo`, ...) is read through to the command
// it runs; `find -exec`, `fd -x` and `xargs` run their inner command on the
// paths they find. A surface agent is held to its surface for the commands
// that write its own files (SURFACE_WRITERS), redirects and find; its other
// programs are its workflow, as in the donor. git is shell.git.mjs's, the
// programs whose writes the guard does not read are shell.programs.mjs's, a
// program it does not know is readers.mjs's, and what the parts share is
// shell.findings.mjs's.
//
// Ported from the judging half of Certifipago's
// .claude/scripts/enforce-agent-writes.mjs.
// ---------------------------------------------------------------------------

import { optionValue, splitArgs } from './expansion.mjs'
import { GLOB_MODE } from './globs.mjs'
import { READERS, unknownProgramVerdict } from './readers.mjs'
import { SAFE, UNKNOWN } from './scan.mjs'
import {
  firstOfChecks,
  isPoliced,
  isReadOnly,
  isSurface,
  opaqueLevel,
  strongestOf,
  targetFinding
} from './shell.findings.mjs'
import { gitVerdict } from './shell.git.mjs'
import { isKnownProgram, programVerdict } from './shell.programs.mjs'
import { FINDING_KIND } from './target.mjs'
import { currentFolder } from './writers.folders.mjs'
import { fileWriters, SURFACE_WRITERS } from './writers.mjs'
import {
  BACKSLASHES,
  BRACES,
  FD_EXEC,
  FD_VALUED,
  FIND_EXEC,
  FIND_EXEC_ENDS,
  FIND_NAMES,
  FIND_PATHS,
  MAX_WRAPPERS,
  TRAILING_SLASHES,
  WILDCARDS,
  WRAPPERS,
  XARGS_VALUED
} from './shell.constant.mjs'

/** The bare name a command is read by: no folder, no extension, lower case. */
export const commandName = ({ arg }) =>
  arg.text
    .replace(/^.*[\\/]/, '')
    .replace(/\.(?:exe|cmd|bat)$/i, '')
    .toLowerCase()

/** The command a wrapper runs, after its own options. */
export const unwrap = ({ args, depth = 0 }) => {
  const name = args.length > 0 ? commandName({ arg: args[0] }) : ''
  const valued = WRAPPERS[name]
  if (!valued || depth >= MAX_WRAPPERS) return args
  if (name === 'command' && ['-v', '-V'].includes(args[1]?.text ?? '')) {
    return []
  }
  // The first word past the wrapper's own options, a valued option's value
  // skipped; the wrapper's name, at 0, is never one.
  const { start } = args.reduce(
    (walk, arg, k) => {
      if (walk.done || k <= walk.skip) return walk
      if (valued.includes(arg.text)) return { ...walk, skip: k + 1 }
      if (arg.text.startsWith('-') || (name === 'env' && /^\w+=/.test(arg.text))) {
        return walk
      }
      return { ...walk, done: true, start: k }
    },
    { done: false, skip: 0, start: args.length }
  )
  // `timeout 60 cmd`: the duration is timeout's own operand.
  const command = name === 'timeout' ? start + 1 : start
  return unwrap({ args: args.slice(command), depth: depth + 1 })
}

// Runs a command with `{}` standing for the files find, fd or xargs feed it;
// a `{}` alone becomes the placeholder itself, a pattern find's names give.
const innerCommand = ({ args, placeholder, state }) =>
  judgeArgs({
    args: args.map((arg) =>
      arg.text === '{}'
        ? { ...placeholder, raw: arg.raw }
        : /\{[^}]*\}/.test(arg.text)
          ? {
              ...arg,
              text: arg.text.replace(BRACES, placeholder.text),
              unknown: [...arg.unknown, ...placeholder.unknown]
            }
          : arg
    ),
    command: { redirects: [], words: [] },
    producer: undefined,
    state
  })

const below = ({ root }) => ({ ...root, text: `${root.text}/${SAFE}` })

// A find root as the literal head of a pattern: its own separators read as
// `/`, and its wildcards escaped, since find reads the root literally.
const rootPattern = ({ root }) =>
  root.text
    .replace(BACKSLASHES, '/')
    .replace(WILDCARDS, '\\$&')
    .replace(TRAILING_SLASHES, '')

// The files find matches below each root, as patterns the guard judges
// without the disk: `<root>/**/<name>` for -name, the path for -path.
const findPatterns = ({ args, roots }) =>
  args.flatMap((arg, at) => {
    const value = args[at + 1]
    if (value === undefined) return []
    if (FIND_NAMES.test(arg.text)) {
      return roots.map((root) => ({
        glob: {
          disk: false,
          mode: GLOB_MODE.findName,
          pattern: `${rootPattern({ root })}/**/${value.text}`
        },
        raw: `${root.raw} -name ${value.raw}`,
        text: value.text,
        unknown: [...root.unknown, ...value.unknown]
      }))
    }
    return FIND_PATHS.test(arg.text)
      ? [
          {
            glob: {
              disk: false,
              mode: GLOB_MODE.findPath,
              pattern: value.text
            },
            raw: `-path ${value.raw}`,
            text: value.text,
            unknown: value.unknown
          }
        ]
      : []
  })

/**
 * The commands find's `-exec`, `-execdir`, `-ok` and `-okdir` run, among
 * find's `args` ({ text }): each its words, and `from` and `to`, the
 * index of its action and of the `;` or `+` that ends it (args.length
 * when none does).
 */
export const findExecs = ({ args }) => {
  const execs = []
  // The index of the action whose command is being read, or undefined.
  const walk = { from: undefined }
  const end = ({ to }) => {
    const { from } = walk
    execs.push({ from, inner: args.slice(from + 1, to), to })
    walk.from = undefined
  }
  args.forEach(({ text }, at) => {
    if (walk.from === undefined) {
      if (FIND_EXEC.test(text)) walk.from = at
    } else if (FIND_EXEC_ENDS.has(text)) end({ to: at })
  })
  if (walk.from !== undefined) end({ to: args.length })
  return execs
}

const findVerdict = ({ args, state }) => {
  const firstExpression = args.findIndex(({ text }) => /^[-(!]/.test(text))
  const starts =
    firstExpression < 0 ? args : args.slice(0, firstExpression)
  const roots = starts.length > 0 ? starts : [currentFolder]
  const patterns = findPatterns({ args, roots })
  const placeholder = patterns[0] ?? below({ root: roots[0] })
  const contained = isPoliced({ state })
  const checks = []
  const execs = new Map(
    findExecs({ args }).map((exec) => [exec.from, exec])
  )
  // The last index an action of find took up to its end.
  const walk = { skip: -1 }
  Array.from(args.entries()).forEach(([k, arg]) => {
    if (k <= walk.skip) return
    const exec = execs.get(k)
    if (exec !== undefined) {
      walk.skip = exec.to
      checks.push(() =>
        innerCommand({ args: exec.inner, placeholder, state })
      )
    } else if (arg.text === '-delete') {
      checks.push(() =>
        strongestOf({
          items: [...roots, ...patterns],
          judge: ({ item: target }) =>
            targetFinding({
              contained,
              state,
              target,
              via: 'find -delete in'
            })
        })
      )
    } else if (
      /^-(?:fprint0?|fprintf|fls)$/.test(arg.text) &&
      args[k + 1]
    ) {
      checks.push(() =>
        targetFinding({
          contained,
          state,
          target: args[k + 1],
          via: arg.text
        })
      )
    }
  })
  return firstOfChecks({ checks })
}

/**
 * The command `fd [PATTERN] [PATH...] -x CMD` runs, among fd's `args`
 * ({ text }): `at`, the index of its `-x`, and `inner`, its words; or
 * undefined when fd runs none.
 */
export const fdCommand = ({ args }) => {
  const at = args.findIndex(({ text }) => FD_EXEC.has(text))
  return at < 0
    ? undefined
    : {
        at,
        inner: args.slice(at + 1).filter(({ text }) => text !== ';')
      }
}

// `fd [PATTERN] [PATH...] -x CMD`: like xargs, a command naming no `{}`
// gets the found path appended.
const fdVerdict = ({ args, state }) => {
  const exec = fdCommand({ args })
  if (exec === undefined) return undefined
  const { operands, options } = splitArgs({
    args: args.slice(0, exec.at),
    valued: FD_VALUED
  })
  const root =
    optionValue({
      flags: ['--search-path', '--base-directory'],
      options
    }) ??
    operands[1] ??
    currentFolder
  const placeholder = below({ root })
  const { inner } = exec
  const named = inner.some(({ text }) => /\{[^}]*\}/.test(text))
  return innerCommand({
    args: named ? inner : [...inner, placeholder],
    placeholder,
    state
  })
}

/**
 * The command xargs runs, among its `args` ({ text }): `start`, the index
 * where it begins, `inner`, its words, and `replace`, the string `-I`
 * names for each input, when one does.
 */
export const xargsCommand = ({ args }) => {
  // xargs' own options up to the first word that is none, a valued
  // option's value skipped; the replace string the last `-I` names.
  const { replace, start } = args.reduce(
    (walk, arg, k) => {
      if (walk.done || k <= walk.skip) return walk
      const { text } = arg
      if (!text.startsWith('-')) return { ...walk, done: true, start: k }
      if (text === '-I') {
        return { ...walk, replace: args[k + 1]?.text, skip: k + 1 }
      }
      if (/^-I.|^--replace=/.test(text)) {
        return { ...walk, replace: text.replace(/^-I|^--replace=/, '') }
      }
      if (text === '-i' || text === '--replace') return { ...walk, replace: '{}' }
      return XARGS_VALUED.test(text) ? { ...walk, skip: k + 1 } : walk
    },
    { done: false, replace: undefined, skip: -1, start: args.length }
  )
  return { inner: args.slice(start), replace, start }
}

const xargsVerdict = ({ args, state }) => {
  const { inner, replace } = xargsCommand({ args })
  if (inner.length === 0) return undefined
  const input = {
    raw: '<input>',
    text: UNKNOWN,
    unknown: ['the paths xargs reads from its input']
  }
  return judgeArgs({
    args:
      replace === undefined
        ? [...inner, input]
        : inner.map((arg) => (arg.text.includes(replace) ? input : arg)),
    command: { redirects: [], words: [] },
    producer: undefined,
    state
  })
}

/** The findings of one command's arguments: what it writes and runs. */
export const judgeArgs = ({ args: wrapped, command, producer, state }) => {
  const args = unwrap({ args: wrapped })
  if (args.length === 0) return undefined
  if (args[0].unknown.length > 0) {
    return {
      kind: FINDING_KIND.variable,
      level: opaqueLevel({ state }),
      names: args[0].unknown,
      shape: args[0].raw
    }
  }
  const name = commandName({ arg: args[0] })
  const rest = args.slice(1)
  if (name === 'xargs') return xargsVerdict({ args: rest, state })
  if (name === 'find') return findVerdict({ args: rest, state })
  if (name === 'fd') return fdVerdict({ args: rest, state })
  if (name === 'git') return gitVerdict({ args: rest, state })
  const writer = fileWriters[name]
  const known =
    writer !== undefined || READERS.has(name) || isKnownProgram({ name })
  if (!known) return unknownProgramVerdict({ args, rest, state })
  const contained =
    isReadOnly({ state }) ||
    (isSurface({ state }) && SURFACE_WRITERS.has(name))
  return firstOfChecks({
    checks: [
      () =>
        writer === undefined
          ? undefined
          : strongestOf({
              items: writer({ args: rest, state }),
              judge: ({ item: target }) =>
                targetFinding({ contained, state, target, via: name })
            }),
      () => programVerdict({ args, command, name, producer, rest, state })
    ]
  })
}
