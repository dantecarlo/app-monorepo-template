// ---------------------------------------------------------------------------
// no-force-sweep.detect — what a tracked file forces or skips, for the LAW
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
import {
  CONSOLE_PROMPT,
  DYNAMIC_WORD,
  FENCE_LANGUAGES,
  FENCE_OPEN,
  FILE_KIND,
  FORCE_KEY,
  HUSKY_OFF,
  LANGUAGE,
  PLACEHOLDER,
  PROCESS_CALLS,
  SKIP_MEMBERS,
  SKIP_OPTIONS,
  SKIPPED_TEST_NAMES,
  SWEEP_FIX,
  TEST_FUNCTIONS,
  WORKFLOW_SKIP_KEY
} from './no-force-sweep.constant.mjs'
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

const markdownFences = ({ text }) =>
  text
    .split(/\r?\n/u)
    .reduce(
      (state, content, index) => {
        if (state.open === null) {
          const opened = content.match(FENCE_OPEN)
          return opened === null
            ? state
            : {
                ...state,
                open: {
                  body: [],
                  fence: opened.groups.fence,
                  info: opened.groups.info.toLowerCase(),
                  start: index + 2
                }
              }
        }
        return content.trim().startsWith(state.open.fence)
          ? { fences: [...state.fences, state.open], open: null }
          : { ...state, open: { ...state.open, body: [...state.open.body, content] } }
      },
      { fences: [], open: null }
    ).fences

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
      line: line + 1
    }))
  const runs = scriptsOf({ node: root }).flatMap((lines) =>
    commandFindings({
      command: lines.map(({ text: content }) => content).join('\n'),
      language: LANGUAGE.BASH,
      line: (lines[0]?.line ?? 0) + 1
    })
  )
  return [...skips, ...runs]
}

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

const jsonFindings = ({ text }) => {
  const parsed = (() => {
    try {
      return { value: JSON.parse(text) }
    } catch {
      return null
    }
  })()
  if (parsed === null) return []
  return jsonCommands({ value: parsed.value }).flatMap((command) =>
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

const nameOf = ({ expression }) => {
  if (ts.isIdentifier(expression)) return expression.text
  return ts.isPropertyAccessExpression(expression) ? expression.name.text : null
}

const rootName = ({ expression }) => {
  if (ts.isIdentifier(expression)) return expression.text
  if (ts.isPropertyAccessExpression(expression)) {
    return rootName({ expression: expression.expression })
  }
  return ts.isCallExpression(expression)
    ? rootName({ expression: expression.expression })
    : null
}

const literalText = ({ node }) =>
  node !== undefined &&
  (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node))
    ? node.text
    : null

const asWord = ({ node }) => {
  const text = literalText({ node })
  if (text === null) return DYNAMIC_WORD
  return /^[\w./:=@%+,-]+$/u.test(text) ? text : `'${text.replaceAll("'", '')}'`
}

const propertyNamed = ({ name, object }) =>
  object.properties.find(
    (property) =>
      ts.isPropertyAssignment(property) &&
      (ts.isIdentifier(property.name) || ts.isStringLiteral(property.name)) &&
      property.name.text === name
  )

// The command line a process call runs: a shell string, or a program and
// its argument list, each word not written as a literal read as a plain word.
const processCommand = ({ call }) => {
  const [first, second] = call.arguments
  const program = literalText({ node: first })
  if (second !== undefined && ts.isArrayLiteralExpression(second)) {
    return [program ?? DYNAMIC_WORD, ...second.elements.map((node) => asWord({ node }))].join(' ')
  }
  return program
}

const huskyOffIn = ({ call }) =>
  call.arguments
    .filter((argument) => ts.isObjectLiteralExpression(argument))
    .map((options) => propertyNamed({ name: 'env', object: options }))
    .filter((env) => env !== undefined && ts.isObjectLiteralExpression(env.initializer))
    .some((env) => {
      const husky = propertyNamed({ name: HUSKY_OFF.key, object: env.initializer })
      return husky !== undefined && literalText({ node: husky.initializer }) === HUSKY_OFF.value
    })

const isSkippedTest = ({ call }) => {
  const { expression } = call
  if (ts.isIdentifier(expression) && SKIPPED_TEST_NAMES.has(expression.text)) {
    return true
  }
  if (
    ts.isPropertyAccessExpression(expression) &&
    SKIP_MEMBERS.has(expression.name.text) &&
    TEST_FUNCTIONS.has(rootName({ expression }))
  ) {
    return true
  }
  return (
    ts.isIdentifier(expression) &&
    TEST_FUNCTIONS.has(expression.text) &&
    call.arguments.some(
      (argument) =>
        ts.isObjectLiteralExpression(argument) &&
        argument.properties.some(
          (property) =>
            ts.isPropertyAssignment(property) &&
            ts.isIdentifier(property.name) &&
            SKIP_OPTIONS.has(property.name.text) &&
            property.initializer.kind !== ts.SyntaxKind.FalseKeyword
        )
    )
  )
}

const callFindings = ({ call, source }) => {
  const line = source.getLineAndCharacterOfPosition(call.getStart(source)).line + 1
  const callee = call.expression.getText(source)
  const forced = (call.arguments ?? [])
    .filter((argument) => ts.isObjectLiteralExpression(argument))
    .some((options) => {
      const force = propertyNamed({ name: FORCE_KEY, object: options })
      return force !== undefined && force.initializer.kind === ts.SyntaxKind.TrueKeyword
    })
  const isCall = ts.isCallExpression(call)
  const command =
    isCall && PROCESS_CALLS.has(nameOf({ expression: call.expression }))
      ? processCommand({ call })
      : null
  return [
    ...(forced
      ? [
          {
            detail: `${callee} force: true`,
            fix: SWEEP_FIX.FORCE_TRUE,
            line,
            option: 'force: true',
            program: callee
          }
        ]
      : []),
    ...(command === null
      ? []
      : commandFindings({ command, language: LANGUAGE.BASH, line })),
    ...(command !== null && huskyOffIn({ call })
      ? [
          {
            detail: `${callee} HUSKY=0`,
            fix: SWEEP_FIX.HUSKY,
            line,
            option: 'HUSKY=0',
            program: callee
          }
        ]
      : []),
    ...(isCall && isSkippedTest({ call })
      ? [
          {
            detail: `a skipped test: ${callee}`,
            fix: SWEEP_FIX.SKIPPED_TEST,
            line
          }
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
      text: isLine ? value.slice(2) : value.slice(2, -2),
      type: isLine ? 'Line' : 'Block'
    })
    return found === null
      ? []
      : [
          {
            detail: `an inline ${found.kind} directive: ${found.directive}`,
            fix: SWEEP_FIX.DIRECTIVE,
            line: lineAt({ index: pos, text })
          }
        ]
  })

const nodesOf = ({ node, source }) => [
  node,
  ...node.getChildren(source).flatMap((child) => nodesOf({ node: child, source }))
]

const codeFindings = ({ path, text }) => {
  const source = ts.createSourceFile(
    path,
    text,
    ts.ScriptTarget.Latest,
    true,
    scriptKindOf({ path })
  )
  const nodes = nodesOf({ node: source, source })
  return [
    ...nodes
      .filter((node) => ts.isCallExpression(node) || ts.isNewExpression(node))
      .flatMap((call) => callFindings({ call, source })),
    ...directiveFindings({ nodes, text })
  ]
}

const readers = [
  { kind: FILE_KIND.WORKFLOW, read: workflowFindings },
  { kind: FILE_KIND.HOOK, read: ({ text }) => commandFindings({ command: text, language: LANGUAGE.BASH, line: 1 }) },
  { kind: FILE_KIND.SHELL, read: ({ text }) => commandFindings({ command: text, language: LANGUAGE.BASH, line: 1 }) },
  { kind: FILE_KIND.POWERSHELL, read: ({ text }) => commandFindings({ command: text, language: LANGUAGE.POWERSHELL, line: 1 }) },
  { kind: FILE_KIND.JSON, read: jsonFindings },
  { kind: FILE_KIND.MARKDOWN, read: markdownFindings },
  { kind: FILE_KIND.CODE, read: codeFindings }
]

export const isSwept = ({ path }) => readers.some(({ kind }) => kind.test(path))

/**
 * Every force or skip a tracked file holds, as `{ detail, fix, line, option?,
 * program? }`, `fix` being what to do instead; `path` is relative to the
 * repository root, with `/`.
 */
export const sweepFile = ({ path, text }) =>
  readers.find(({ kind }) => kind.test(path))?.read({ path, text }) ?? []
