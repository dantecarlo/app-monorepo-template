// ---------------------------------------------------------------------------
// powershell — the write guard's reading of Claude Code's PowerShell tool.
// The guard does not parse PowerShell, so a policed agent (read-only or held
// to a surface) is refused the tool, as the donor refuses it, and told to
// run the command through Bash. Anyone else is asked only when the command
// holds a write, a write cmdlet, one of its aliases or a redirection to a
// file, and also names a rule path (mentions.mjs); otherwise nothing.
//
// The write cmdlets are Set-Content, Out-File, Add-Content, New-Item,
// Copy-Item, Move-Item, Remove-Item, Rename-Item, Clear-Content and
// Tee-Object, by name, module-qualified, or by alias. A redirection is a
// `>` outside quotes, with its stream (`2>`, `*>`) and `>>`; `2>&1` merges
// streams and writes no file. A copy's or a move's source and destination
// are bound as PowerShell binds them: by a parameter's name, alias or any
// prefix, with the value after a `:` or next, else by position. A copy or a
// move into a folder (`.`, `..`, a final separator, or a folder on the
// disk) is also judged by the name the file gets there.
// ---------------------------------------------------------------------------

import { namedRule } from './mentions.mjs'
import { absolutePath } from './paths.mjs'
import { LEVEL } from './target.mjs'
import { lastSegmentOf } from './writers.folders.mjs'
import {
  COPIES,
  FOLDER_SPELLING,
  MOVES,
  NULL_TARGET,
  PARAMETER,
  PARAMETERS,
  PARAMETER_ALIASES,
  POLICED,
  PREFIX_ORDER,
  QUOTED,
  REDIRECT_TOKEN,
  ROLE,
  STATEMENT_END,
  STREAM,
  TOKEN,
  TRAILING_SEPARATORS,
  WRITE_CMDLETS
} from './powershell.constant.mjs'
export { WRITE_CMDLETS } from './powershell.constant.mjs'

const escaped = ({ text }) => text.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&')

// A cmdlet where a command can start: at the start, after a blank, a `;`,
// a `|`, a bracket, `&` or `=`, and before a blank, the end or a closer.
const cmdlet = new RegExp(
  `(?:^|[\\s;|({&=])(?:Microsoft\\.PowerShell\\.(?:Management|Utility)\\\\)?(${WRITE_CMDLETS.map(
    (text) => escaped({ text })
  ).join('|')})(?=$|[\\s;|)}])`,
  'iu'
)

// The first redirection to a file outside quotes, as written: `>`, `>>`,
// `2>`, `*>`. A redirect to `$null` discards its stream and writes no file.
// The command is read in tokens (REDIRECT_TOKEN): a quoted string, an
// escaped character, an operator `>` or `>>`, or a run of anything else, so
// a `>` inside quotes or after a backtick is never one.
const redirectOf = ({ command }) => {
  const found = Array.from(command.matchAll(REDIRECT_TOKEN)).find(
    ({ 0: token, index }) => {
      if (!token.startsWith('>')) return false
      const after = index + token.length
      return command[after] !== '&' && !NULL_TARGET.test(command.slice(after))
    }
  )
  if (found === undefined) return undefined
  const before = command[found.index - 1] ?? ''
  const stream = STREAM.test(before) ? before : ''
  return `${stream}>${found[0].length === 2 ? '>' : ''}`
}

/** The write `command` holds, as written, or undefined. */
export const writeOf = ({ command }) =>
  cmdlet.exec(command)?.[1] ?? redirectOf({ command })

const cmdletsAnywhere = new RegExp(cmdlet.source, 'giu')

// The role of the parameter `name` binds to: its full name, an alias, or
// any prefix, as PowerShell matches them, case aside. An unknown name is
// read as a switch.
const roleOf = ({ name }) => {
  const lower = name.toLowerCase()
  const full = PARAMETER_ALIASES[lower] ?? lower
  if (Object.hasOwn(PARAMETERS, full)) return PARAMETERS[full]
  const roles = new Set(
    Object.entries(PARAMETERS)
      .filter(([parameter]) => parameter.startsWith(lower))
      .map(([, role]) => role)
  )
  return PREFIX_ORDER.find((role) => roles.has(role)) ?? ROLE.switch
}

const unquoted = ({ token }) => token.replace(QUOTED, '$2')

// The source and destination of one copy or move: -Path or -LiteralPath
// and -Destination by name, each bound by a prefix or an alias, with its
// value after a `:` or next; otherwise Path takes the first positional
// token and Destination the next one left.
const copyOf = ({ text }) => {
  const tokens = text.match(TOKEN) ?? []
  // The positional tokens, and the first value each role is bound to; a
  // token a parameter takes as its value is skipped.
  const { bound, positional } = tokens.reduce(
    (walk, token, at) => {
      if (at <= walk.skip) return walk
      const parameter = PARAMETER.exec(token)
      if (parameter === null) {
        return { ...walk, positional: [...walk.positional, token] }
      }
      const [, name, attached] = parameter
      const role = roleOf({ name })
      // A switch takes no next token, unless its `:` leaves the value there.
      if (role === ROLE.switch) {
        return attached === '' ? { ...walk, skip: at + 1 } : walk
      }
      const value = attached || tokens[at + 1]
      return {
        ...walk,
        bound:
          role === ROLE.valued
            ? walk.bound
            : { ...walk.bound, [role]: walk.bound[role] ?? value },
        skip: attached ? walk.skip : at + 1
      }
    },
    { bound: {}, positional: [], skip: -1 }
  )
  const free = [...positional]
  const source = bound.source ?? free.shift()
  return { destination: bound.destination ?? free.shift(), source }
}

const isDirectory = ({ cwd, host, text }) => {
  try {
    return (
      host.isDirectory?.({ path: absolutePath({ cwd, host, text }) }) ===
      true
    )
  } catch {
    return false
  }
}

// What a copy or move into a folder writes: the source's name in it, when
// the destination is `.`, `..`, ends in a separator or is a folder on the
// disk.
const intoFolder = ({ copy, cwd, host }) => {
  if (copy.source === undefined || copy.destination === undefined)
    return []
  const folder = unquoted({ token: copy.destination })
  if (
    !FOLDER_SPELLING.test(folder) &&
    !isDirectory({ cwd, host, text: folder })
  ) {
    return []
  }
  const name = lastSegmentOf({ text: unquoted({ token: copy.source }) })
  return name === '' || FOLDER_SPELLING.test(name)
    ? []
    : [`${folder.replace(TRAILING_SEPARATORS, '')}/${name}`]
}

/**
 * The text whose rule paths make `command` a write of one: the whole
 * command, or, when every write it holds is a copy, only what the copies
 * write to, since a copy of a rule file elsewhere edits none. A copy or a
 * move into a folder adds the name the file gets there.
 */
const scannedText = ({ command, cwd, host }) => {
  const writes = [...command.matchAll(cmdletsAnywhere)]
  const copies = writes.flatMap((match) => {
    const cmdlet = match[1].toLowerCase()
    if (!COPIES.has(cmdlet) && !MOVES.has(cmdlet)) return []
    const rest = command.slice(match.index + match[0].length)
    const end = rest.search(STATEMENT_END)
    return [copyOf({ text: end < 0 ? rest : rest.slice(0, end) })]
  })
  const into = copies.flatMap((copy) => intoFolder({ copy, cwd, host }))
  const copiesOnly =
    writes.length > 0 &&
    writes.every((match) => COPIES.has(match[1].toLowerCase())) &&
    redirectOf({ command }) === undefined
  if (!copiesOnly) return [command, ...into].join(' ')
  return [
    ...copies
      .map(({ destination }) => destination)
      .filter((destination) => destination !== undefined),
    ...into
  ].join(' ')
}

/**
 * The finding for one PowerShell call: a deny for a policed agent; for
 * anyone else, an ask when it writes and names a rule path, carrying the
 * write and the named rule, and undefined otherwise.
 */
export const judgePowerShell = ({ actor, command, cwd, host, policy }) => {
  if (POLICED.includes(actor.kind)) {
    return { kind: 'powershell', level: LEVEL.deny }
  }
  const write = writeOf({ command })
  if (write === undefined) return undefined
  const named = namedRule({
    cwd,
    host,
    policy,
    text: scannedText({ command, cwd: cwd ?? undefined, host })
  })
  return named === undefined
    ? undefined
    : { kind: 'powershell', level: LEVEL.ask, named, write }
}
