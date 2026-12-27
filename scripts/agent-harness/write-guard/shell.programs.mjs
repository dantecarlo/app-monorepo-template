// ---------------------------------------------------------------------------
// shell.programs — the programs whose writes the guard does not read from
// their arguments: inner shells, `eval`, `cmd /c`, PowerShell, node and
// python code, package managers, the JS tools in a writing form, codegraph's
// lifecycle commands and `gh pr checkout`. A read-only agent is refused each
// one; for anyone else it is opaque, and decide asks only when the command
// names a rule path. The text of an inner shell (`bash -c`, `eval`, a
// here-doc fed to `sh`) is judged as a Bash command of its own for anyone
// but a read-only agent; perl and ruby code is read for the calls that write
// or start a process. Inline code is read (inline-code.mjs): the commands it
// starts are judged as Bash commands and the paths it writes as targets.
//
// Ported from the read-only half of Certifipago's
// .claude/scripts/enforce-agent-writes.mjs.
// ---------------------------------------------------------------------------

import { literal, optionValue, splitArgs } from './expansion.mjs'
import {
  INTERPRETERS,
  interpreterCode,
  readCode
} from './inline-code.mjs'
import { cachedClassify, isDeadline, TARGET_KIND } from './paths.mjs'
import { patchPaths } from './patch-paths.mjs'
import { UNKNOWN } from './scan.mjs'
import {
  firstOfChecks,
  isPoliced,
  isReadOnly,
  opaqueLevel,
  strongestOf,
  targetFinding
} from './shell.findings.mjs'
import { isWhole, stdinTexts } from './stdin-text.mjs'
import { LEVEL } from './target.mjs'
import {
  CODEGRAPH_READS,
  JS_TOOLS,
  PACKAGE_MANAGERS,
  pnpmWrite,
  REPORT_FLAGS,
  toolWrite
} from './writers.tools.mjs'
import {
  CODE_FLAG,
  COMMAND_FLAG,
  JUDGED,
  NPX,
  PATCH_MARK,
  PATCH_PROGRAMS,
  SHAPE_WORDS,
  SHELLS,
  WRITING_CODE
} from './shell.constant.mjs'
export { COMMAND_FLAG, SHELLS } from './shell.constant.mjs'

// The text an inner shell runs, judged as a Bash command of its own; one
// built from what the guard cannot see is opaque.
const innerShell = ({ shape, state, word }) => {
  if (word === undefined) return undefined
  if (word.text.includes(UNKNOWN) || word.unknown.length > 0) {
    return { kind: 'shell', level: LEVEL.opaque, shape }
  }
  return state.judgeText({ command: word.text })
}

// perl -e and ruby -e: the code, read for the calls that write.
const scriptVerdict = ({ language, rest, state }) => {
  const code = rest
    .filter((_, at) => CODE_FLAG.test(rest[at - 1]?.text ?? ''))
    .map(({ text }) => text)
    .join('\n')
  if (code === '' || !WRITING_CODE[language].test(code)) return undefined
  return {
    kind: 'code',
    level: opaqueLevel({ state }),
    shape: `${language} -e`,
    why: 'may write files or start a process'
  }
}

// `eslint -o`, `vitest --outputFile`: a report file is a write like any
// other.
const reportTarget = ({ rest, state }) => {
  const { options } = splitArgs({ args: rest, valued: REPORT_FLAGS })
  const output = optionValue({ flags: REPORT_FLAGS, options })
  return output
    ? targetFinding({
        contained: isReadOnly({ state }),
        state,
        target: output,
        via: '-o'
      })
    : undefined
}

const isScratch = ({ state, text }) => {
  try {
    return (
      cachedClassify({
        cwd: state.cwd ?? undefined,
        host: state.host,
        text
      }).kind === TARGET_KIND.scratch
    )
  } catch (error) {
    if (isDeadline({ error })) throw error
    return false
  }
}

// The code a node or python call runs: every command it starts, judged as
// a Bash command, every path it writes, and code built at run time, which
// passes only when it builds its paths from the OS temp dir or every path
// literal it holds is scratch.
const codeVerdict = ({ code, language, shape, state }) => {
  const read = readCode({ code, language })
  const level = opaqueLevel({ state })
  const settled = () =>
    read.builder ||
    (read.literals.length > 0 &&
      read.literals.every((text) => isScratch({ state, text })))
  return firstOfChecks({
    checks: [
      () =>
        strongestOf({
          items: read.spawned.commands,
          judge: ({ item: command }) => {
            const inner = state.judgeText({ command })
            return inner?.level === LEVEL.deny
              ? {
                  kind: 'code',
                  level,
                  shape,
                  why: `starts \`${command}\``
                }
              : inner
          }
        }),
      () =>
        strongestOf({
          items: read.written.filter((text) => text !== undefined),
          judge: ({ item: text }) =>
            targetFinding({
              contained: isReadOnly({ state }),
              state,
              target: literal({ text }),
              via: shape
            })
        }),
      () => {
        const opaque =
          read.spawned.opaque || read.written.includes(undefined)
        if (!opaque || settled()) return undefined
        return {
          kind: 'code',
          level,
          shape,
          why: read.spawned.opaque
            ? 'starts a process built at run time'
            : 'writes a path built at run time, not from os.tmpdir() or mkdtemp'
        }
      }
    ]
  })
}

const interpreterVerdict = ({ args, command, name, producer, state }) => {
  const code = interpreterCode({ args, command, name, producer })
  if (code === undefined) return undefined
  const level = opaqueLevel({ state })
  if (code.kind === 'pip') {
    return {
      kind: 'tool',
      level,
      shape: code.shape,
      why: 'installs packages'
    }
  }
  if (code.kind === 'pipe') {
    return {
      kind: 'code',
      level,
      shape: code.shape,
      why: 'arrives through a pipe this hook cannot read'
    }
  }
  return strongestOf({
    items: code.codes,
    judge: ({ item }) =>
      codeVerdict({
        code: item,
        language: code.language,
        shape: code.shape,
        state
      })
  })
}

/** Whether programVerdict knows `name`, so it is no unknown program. */
export const isKnownProgram = ({ name }) =>
  JUDGED.has(name) ||
  SHELLS.has(name) ||
  INTERPRETERS.has(name) ||
  PACKAGE_MANAGERS.has(name) ||
  JS_TOOLS.has(name)

// The texts a patch program may apply, from its words or from stdin, and
// whether the source shows them whole. A word that holds a variable or a
// substitution is not: the guard follows an assignment in source order, and
// `false && p=…` never runs.
const patchTextsOf = ({ command, producer, rest }) => {
  if (rest.length === 0) {
    return stdinTexts({ command, producer }) ?? { settled: false, texts: [] }
  }
  const whole = command.words
    .filter((word) => isWhole({ word }))
    .map(({ raw }) => raw)
  return {
    settled: rest.every(({ raw }) => whole.includes(raw)),
    texts: rest.map(({ text }) => text)
  }
}

// The findings of a patch program: each file its patch names, read from the
// folder it runs in, and an opaque one when the patch may name a file its
// source does not show, or holds no header the guard reads.
const patchVerdict = ({ command, name, producer, rest, state }) => {
  const { settled, texts } = patchTextsOf({ command, producer, rest })
  const paths = texts.flatMap((text) => patchPaths({ text }))
  const isRead =
    settled &&
    (paths.length > 0 || !texts.some((text) => text.includes(PATCH_MARK)))
  return firstOfChecks({
    checks: [
      () =>
        strongestOf({
          items: paths,
          judge: ({ item: path }) =>
            targetFinding({
              contained: isPoliced({ state }),
              state,
              target: literal({ text: path }),
              via: name
            })
        }),
      () =>
        isRead
          ? undefined
          : {
              kind: 'code',
              level: opaqueLevel({ state }),
              shape: name,
              why:
                'applies a patch this hook cannot read whole; feed it one ' +
                "here-doc with a quoted delimiter, <<'EOF'"
            }
    ]
  })
}

/** The finding of a program whose writes the guard does not read. */
export const programVerdict = ({
  args,
  command,
  name,
  producer,
  rest,
  state
}) => {
  const texts = rest.map(({ text }) => text)
  const level = opaqueLevel({ state })
  const readOnly = isReadOnly({ state })
  if (SHELLS.has(name)) {
    const flag = texts.findIndex((text) => COMMAND_FLAG.test(text))
    if (flag >= 0) {
      const shape = `${name} -c`
      return readOnly
        ? { kind: 'shell', level, shape }
        : innerShell({ shape, state, word: rest[flag + 1] })
    }
    const script = texts.find((text) => !text.startsWith('-'))
    const fed =
      script === undefined ? stdinTexts({ command, producer }) : undefined
    if (fed === undefined) return undefined
    const shape = `${name} reading commands from stdin`
    if (readOnly || fed.texts.length === 0) {
      return { kind: 'shell', level, shape }
    }
    return strongestOf({
      items: fed.texts,
      judge: ({ item: text }) => state.judgeText({ command: text })
    })
  }
  if (PATCH_PROGRAMS.has(name)) {
    return patchVerdict({ command, name, producer, rest, state })
  }
  if (name === 'eval') {
    if (readOnly) return { kind: 'shell', level, shape: 'eval' }
    return innerShell({
      shape: 'eval',
      state,
      word: {
        text: texts.join(' '),
        unknown: rest.flatMap(({ unknown }) => unknown)
      }
    })
  }
  if (name === 'perl' || name === 'ruby') {
    return scriptVerdict({ language: name, rest, state })
  }
  if (name === 'cmd' && texts.some((text) => /^\/+[ck]$/i.test(text))) {
    return { kind: 'shell', level, shape: 'cmd /c' }
  }
  if (name === 'powershell' || name === 'pwsh') {
    return texts.some((text) => /^-f(?:ile)?$/i.test(text))
      ? undefined
      : { kind: 'shell', level, shape: `${name} -Command` }
  }
  if (INTERPRETERS.has(name)) {
    return interpreterVerdict({
      args: rest,
      command,
      name,
      producer,
      state
    })
  }
  const shape = args
    .slice(0, SHAPE_WORDS)
    .map(({ raw }) => raw)
    .join(' ')
  const tool = rest[0]?.text
  if (!readOnly && NPX.has(name) && JS_TOOLS.has(tool)) {
    const why = toolWrite({ name: tool, rest: rest.slice(1) })
    return firstOfChecks({
      checks: [
        () => (why ? { kind: 'tool', level, shape, why } : undefined),
        () => reportTarget({ rest: rest.slice(1), state })
      ]
    })
  }
  if (PACKAGE_MANAGERS.has(name)) {
    return { kind: 'tool', level, shape, why: 'runs a package manager' }
  }
  if (name === 'pnpm' || JS_TOOLS.has(name)) {
    const why =
      name === 'pnpm' ? pnpmWrite({ rest }) : toolWrite({ name, rest })
    return firstOfChecks({
      checks: [
        () => (why ? { kind: 'tool', level, shape, why } : undefined),
        () => reportTarget({ rest, state })
      ]
    })
  }
  if (name === 'codegraph') {
    const sub = texts.find((text) => !text.startsWith('-'))
    return sub === undefined || CODEGRAPH_READS.has(sub)
      ? undefined
      : {
          kind: 'tool',
          level,
          shape: `codegraph ${sub}`,
          why:
            'changes the index setup; explore, query, status, node, ' +
            'files, callers, callees, impact, affected and sync read'
        }
  }
  if (
    name === 'gh' &&
    ['pr checkout', 'repo clone'].includes(texts.slice(0, 2).join(' '))
  ) {
    return { kind: 'tool', level, shape, why: 'changes the working tree' }
  }
  return undefined
}
