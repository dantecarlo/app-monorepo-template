// ---------------------------------------------------------------------------
// verify-no-force.detect — what a tracked file forces or skips, for the LAW
// "A check is never forced or skipped" (AGENTS.md; harness/lint-rules
// LINT-11). Every command is judged by the no-force hook's own readers,
// `bashForce` and `powershellForce`, so the hook and the sweep share one
// definition of a force; every comment by the inline-directive detector of
// local/no-inline-directive.
//
// A file is read by its kind: a shell script or git hook, a PowerShell
// script, a CI workflow, a JSON config, a Markdown file's shell fences, or
// JavaScript and TypeScript source. A command the readers cannot read is a
// finding of its own: the sweep fails closed.
// ---------------------------------------------------------------------------

import ts from 'typescript'

import { findInlineDirective } from '../eslint-local-rules/inline-directive.detect.mjs'
import {
  bashForce,
  powershellForce
} from './agent-harness/no-force/command.mjs'
import { workspaceOf } from './app-source.mjs'
import {
  COMMENT_OPENING,
  CONSOLE_PROMPT,
  DYNAMIC_WORD,
  FENCE_LANGUAGES,
  FENCE_OPEN,
  FILE_KIND,
  LANGUAGE,
  NOT_READ,
  PLACEHOLDER,
  SDD_COMMAND_KEY,
  SWEEP_FIX,
  WORKFLOW_SKIP_KEY
} from './verify-no-force.constant.mjs'
import { readCall } from './verify-no-force.calls.mjs'
import { readWorkflow, scriptsOf, valueOf } from './workflow-yaml.detect.mjs'

const lineAt = ({ index, text }) =>
  index < 0 ? 1 : text.slice(0, index).split('\n').length

// The findings of one command line, `line` being where it starts.
const commandFindings = ({ command, language, line }) => {
  const verdict =
    language === LANGUAGE.POWERSHELL
      ? powershellForce({ command })
      : bashForce({ command })
  if (verdict === undefined) return []
  if (verdict.unreadable !== undefined) {
    return [
      {
        detail: `a command the no-force reader cannot read: ${verdict.unreadable}`,
        fix: SWEEP_FIX.UNREADABLE,
        line
      }
    ]
  }
  return [
    {
      detail: `${verdict.program} ${verdict.option}`,
      fix: SWEEP_FIX.FORCE,
      line:
        line - 1 + lineAt({ index: command.indexOf(verdict.option), text: command }),
      option: verdict.option,
      program: verdict.program
    }
  ]
}

const markdownFences = ({ text }) => {
  const fences = []
  const reading = { open: null }
  text.split(/\r?\n/u).forEach((content, index) => {
    if (reading.open === null) {
      const opened = content.match(FENCE_OPEN)
      if (opened === null) return
      reading.open = {
        body: [],
        fence: opened.groups.fence,
        info: opened.groups.info.toLowerCase(),
        start: index + 2
      }
    } else if (content.trim().startsWith(reading.open.fence)) {
      fences.push(reading.open)
      reading.open = null
    } else reading.open.body.push(content)
  })
  return fences
}

// A doc's placeholder (`<file>`, `<change>`) stands for one word.
const withPlaceholdersAsWords = ({ lines }) =>
  lines.map((content) => content.replaceAll(PLACEHOLDER, DYNAMIC_WORD))

const markdownFindings = ({ text }) =>
  markdownFences({ text })
    .filter(({ info }) => Object.hasOwn(FENCE_LANGUAGES, info))
    .flatMap(({ body, info, start }) =>
      commandFindings({
        command: withPlaceholdersAsWords({
          lines:
            info === 'console'
              ? body
                  .filter((content) => CONSOLE_PROMPT.test(content))
                  .map((content) => content.replace(CONSOLE_PROMPT, ''))
              : body
        }).join('\n'),
        language: FENCE_LANGUAGES[info],
        line: start
      })
    )

const workflowNodes = ({ node }) => [
  node,
  ...node.children.flatMap((child) => workflowNodes({ node: child }))
]

const workflowFindings = ({ text }) => {
  const { root } = readWorkflow({ text })
  const skips = workflowNodes({ node: root })
    .filter(({ key }) => key === WORKFLOW_SKIP_KEY)
    .filter((node) => valueOf({ node }) !== 'false')
    .map(({ line }) => ({
      detail: `${WORKFLOW_SKIP_KEY}: true`,
      fix: SWEEP_FIX.WORKFLOW,
      line
    }))
  const runs = scriptsOf({ node: root }).flatMap((lines) =>
    commandFindings({
      command: lines.map(({ text: content }) => content).join('\n'),
      language: LANGUAGE.BASH,
      line: lines[0].line
    })
  )
  return [...skips, ...runs]
}

// The commands an agent runs from the SDD config: the value of every key
// named `command` or ending in `_command`, read with the workflows' reader.
const sddConfigFindings = ({ text }) =>
  workflowNodes({ node: readWorkflow({ text }).root })
    .filter(({ key }) => key !== null && SDD_COMMAND_KEY.test(key))
    .flatMap((node) =>
      commandFindings({
        command: valueOf({ node }),
        language: LANGUAGE.BASH,
        line: node.line
      })
    )

// Every command a JSON config holds: the `scripts` of a package.json, and
// each object's `command` with its `args`.
const jsonCommands = ({ value }) => {
  if (Array.isArray(value)) return value.flatMap((item) => jsonCommands({ value: item }))
  if (value === null || typeof value !== 'object') return []
  const own = [
    ...(typeof value.command === 'string'
      ? [
          [value.command, ...(Array.isArray(value.args) ? value.args : [])]
            .filter((word) => typeof word === 'string')
            .join(' ')
        ]
      : []),
    ...(value.scripts !== null && typeof value.scripts === 'object'
      ? Object.values(value.scripts).filter((script) => typeof script === 'string')
      : [])
  ]
  return [
    ...own,
    ...Object.entries(value)
      .filter(([key]) => key !== 'scripts')
      .flatMap(([, child]) => jsonCommands({ value: child }))
  ]
}

// The value of a JSON file, or the problem that keeps it from being read. A
// config may hold comments and trailing commas, as tsconfig.json does, which
// TypeScript's own reader takes.
const readJson = ({ path, text }) => {
  try {
    return { value: JSON.parse(text) }
  } catch {
    const { config, error } = ts.parseConfigFileTextToJson(path, text)
    return error === undefined ? { value: config } : { problem: error }
  }
}

const jsonFindings = ({ path, text }) => {
  const { problem, value } = readJson({ path, text })
  if (problem !== undefined) {
    return [
      {
        detail: `a JSON file that does not parse: ${ts.flattenDiagnosticMessageText(problem.messageText, ' ')}`,
        fix: SWEEP_FIX.JSON,
        line: lineAt({ index: problem.start ?? 0, text })
      }
    ]
  }
  return jsonCommands({ value }).flatMap((command) =>
    commandFindings({
      command,
      language: LANGUAGE.BASH,
      line: lineAt({ index: text.indexOf(command.split(' ')[0]), text })
    })
  )
}

// -- JavaScript and TypeScript -----------------------------------------------

const scriptKindOf = ({ path }) =>
  /\.tsx$/u.test(path)
    ? ts.ScriptKind.TSX
    : /\.[cm]?ts$/u.test(path)
      ? ts.ScriptKind.TS
      : ts.ScriptKind.JS

const callFindings = ({ at, call }) => {
  const [line, lastLine] = [call.getStart(at.file), call.end].map(
    (position) => at.file.getLineAndCharacterOfPosition(position).line + 1
  )
  const callee = call.expression.getText(at.file)
  const { commands, isForced, isHuskyOff, isSkippedTest } = readCall({
    at,
    call
  })
  const finding = ({ detail, fix, option }) => ({
    detail: detail ?? `${callee} ${option}`,
    fix,
    line,
    ...(option === undefined ? {} : { option, program: callee })
  })
  return [
    ...(isForced
      ? [finding({ fix: SWEEP_FIX.FORCE_TRUE, option: 'force: true' })]
      : []),
    // A command kept elsewhere may run over more lines than the call has.
    ...commands
      .flatMap((command) =>
        commandFindings({ command, language: LANGUAGE.BASH, line })
      )
      .map((found) => ({ ...found, line: Math.min(found.line, lastLine) })),
    ...(isHuskyOff
      ? [finding({ fix: SWEEP_FIX.HUSKY, option: 'HUSKY=0' })]
      : []),
    ...(isSkippedTest
      ? [
          finding({
            detail: `a skipped test: ${callee}`,
            fix: SWEEP_FIX.SKIPPED_TEST
          })
        ]
      : [])
  ]
}

// Every comment of the file, once: the leading and trailing comments of
// every node and token.
const commentsOf = ({ nodes, text }) => [
  ...new Map(
    nodes
      .flatMap((node) => [
        ...(ts.getLeadingCommentRanges(text, node.getFullStart()) ?? []),
        ...(ts.getTrailingCommentRanges(text, node.end) ?? [])
      ])
      .map((range) => [range.pos, range])
  ).values()
]

const directiveFindings = ({ nodes, text }) =>
  commentsOf({ nodes, text }).flatMap(({ end, kind, pos }) => {
    const isLine = kind === ts.SyntaxKind.SingleLineCommentTrivia
    const value = text.slice(pos, end)
    const found = findInlineDirective({
      text: isLine
        ? value.slice(COMMENT_OPENING)
        : value.slice(COMMENT_OPENING, -2),
      type: isLine ? 'Line' : 'Block'
    })
    return found === null
      ? []
      : [
          {
            detail: `an inline ${found.kind} directive: ${found.directive}`,
            fix: SWEEP_FIX.DIRECTIVE,
            line: lineAt({ index: pos + COMMENT_OPENING + found.index, text })
          }
        ]
  })

const nodesOf = ({ node, source }) => [
  node,
  ...node.getChildren(source).flatMap((child) => nodesOf({ node: child, source }))
]

// The JSDoc tree is not built: no reader here uses it, and TypeScript 6.0.3
// never returns from a JSDoc that ends in `@tag-` and its closing mark.
const codeFindings = ({ path, readText, text }) => {
  const source = ts.createSourceFile(
    path,
    text,
    {
      jsDocParsingMode: ts.JSDocParsingMode.ParseNone,
      languageVersion: ts.ScriptTarget.Latest
    },
    true,
    scriptKindOf({ path })
  )
  const nodes = nodesOf({ node: source, source })
  const at = { appDir: workspaceOf({ path }) ?? '', file: source, readText }
  return [
    ...nodes
      .filter((node) => ts.isCallExpression(node) || ts.isNewExpression(node))
      .flatMap((call) => callFindings({ at, call })),
    ...directiveFindings({ nodes, text })
  ]
}

const readers = [
  { kind: FILE_KIND.WORKFLOW, read: workflowFindings },
  { kind: FILE_KIND.HOOK, read: ({ text }) => commandFindings({ command: text, language: LANGUAGE.BASH, line: 1 }) },
  { kind: FILE_KIND.SHELL, read: ({ text }) => commandFindings({ command: text, language: LANGUAGE.BASH, line: 1 }) },
  { kind: FILE_KIND.POWERSHELL, read: ({ text }) => commandFindings({ command: text, language: LANGUAGE.POWERSHELL, line: 1 }) },
  { kind: FILE_KIND.JSON, read: jsonFindings },
  { kind: FILE_KIND.SDD_CONFIG, read: sddConfigFindings },
  { kind: FILE_KIND.MARKDOWN, read: markdownFindings },
  { kind: FILE_KIND.CODE, read: codeFindings }
]

export const isSwept = ({ path }) => readers.some(({ kind }) => kind.test(path))

/**
 * The kind of a tracked file: `{ kind, read }` of the reader that takes it,
 * `{ kind, why }` of the entry of NOT_READ that lists it, or `{}` for a file
 * of neither.
 */
export const kindOf = ({ path }) => {
  const reader = readers.find(({ kind }) => kind.test(path))
  if (reader !== undefined) return { kind: reader.kind, read: reader.read }
  const listed = NOT_READ.find(({ kind }) => kind.test(path))
  return listed === undefined ? {} : { kind: listed.kind, why: listed.why }
}

/**
 * Every force or skip a tracked file holds, as `{ detail, fix, line, option?,
 * program? }`, `fix` being what to do instead; `path` is relative to the
 * repository root, with `/`. `readText({ path })` answers the text of another
 * file of the repository, or null: a constant a call takes from one is read
 * there. A file of a kind the sweep neither reads nor lists as not read is a
 * finding of its own.
 */
export const sweepFile = ({ path, readText, text }) => {
  const { kind, read } = kindOf({ path })
  if (read !== undefined) return read({ path, readText, text })
  return kind === undefined
    ? [
        {
          detail: 'a file of a kind the sweep neither reads nor lists as not read',
          fix: SWEEP_FIX.UNCLASSIFIED,
          line: 1
        }
      ]
    : []
}
