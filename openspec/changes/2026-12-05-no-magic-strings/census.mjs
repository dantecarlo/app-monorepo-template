#!/usr/bin/env node
// ---------------------------------------------------------------------------
// The census of the change 2026-12-05-no-magic-strings: every string literal
// of the non-test source of every app (`apps/*/src`) and every package
// (`packages/*/src`), classified by kind, with the owner its constant belongs
// to under the fractal rule (docs/architecture/shared.md § 2).
//
// It reads and writes nothing. The apply phase re-runs it before each area
// it moves, and once the rule is on, when every kind the rule refuses reads 0.
//
// A literal is a string literal, a template literal with no substitution, a
// template literal whose text parts are not all empty (counted once), or a
// JSX text child that is not blank. A template made only of substitutions
// holds no literal text and is not counted. Skipped, as ESLint skips them: a
// test (*.test.*, *.spec.*, or a file under __tests__/, __mocks__/ or
// src/test/, the scope of verify:maps), a *.d.ts, and the generated
// packages/supabase/src/types.ts that eslint.config.mjs ignores.
//
// Usage, from the repository root:
//   node openspec/changes/2026-12-05-no-magic-strings/census.mjs
//   node openspec/changes/2026-12-05-no-magic-strings/census.mjs --kind jsx-prop
//   node openspec/changes/2026-12-05-no-magic-strings/census.mjs --json
// ---------------------------------------------------------------------------

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, relative } from 'node:path'
import { argv, stdout } from 'node:process'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'

// The folder whose *.constant.* a literal of a file moves to, read from the
// layer contract (census.owner.mjs).
import { ownerOf } from './census.owner.mjs'

const WORKSPACE_FILE = 'pnpm-workspace.yaml'

const findRoot = ({ from }) =>
  existsSync(join(from, WORKSPACE_FILE))
    ? from
    : dirname(from) === from
      ? null
      : findRoot({ from: dirname(from) })

const ROOT = findRoot({ from: dirname(fileURLToPath(import.meta.url)) })
const ts = createRequire(join(ROOT, 'package.json'))('typescript')

// The command line, read only when the census runs as a script.
const readOptions = () =>
  parseArgs({
    options: {
      json: { default: false, type: 'boolean' },
      kind: { type: 'string' }
    }
  }).values

const SOURCE_EXTENSIONS = /\.(ts|tsx|mts|mjs|js|jsx)$/u
const DECLARATION = /\.d\.ts$/u
const TEST_FILE = /\.(test|spec)\.[cm]?[jt]sx?$/u
const TEST_SEGMENTS = ['/__tests__/', '/__mocks__/', '/src/test/']
const GENERATED = new Set(['packages/supabase/src/types.ts'])
const IGNORED_DIRS = new Set(['node_modules', 'dist', '.next', '.expo', '.turbo', 'coverage'])
const CONSTANT_FILE = /\.constant\.[cm]?[jt]sx?$/u
const STYLE_FILE = /\.style\.[cm]?[jt]sx?$/u
const TYPE_FILE = /\.type\.[cm]?ts$/u

// Where the constant of each kind belongs; `allowed` kinds stay where they are.
const KINDS = {
  'allowed:constant-file': 'allowed: a *.constant.* file',
  'allowed:module-specifier': 'allowed: an import or export specifier',
  'allowed:style-file': 'allowed: a *.style.* file',
  'allowed:translation-key': "allowed: a typed key, the key of the one object an IAppTranslator's t takes",
  'allowed:type-file-literal-type': 'allowed: a literal type in a *.type.* file',
  'array-element': "the owner's *.constant.* (a list it names)",
  'call-argument': "the owner's *.constant.*",
  'class-string': "the block's *.style.* (LAW: styling lives in the components)",
  comparison: 'the enum or const object of the value compared, in its owner',
  'conditional-or-concat': "the owner's *.constant.*",
  'css-value': "the block's *.style.*",
  'default-value': "the block's own *.constant.* (its default props)",
  directive: 'framework-forced literal: open question Q5',
  'element-access-key': "the owner's *.constant.*",
  'empty-or-whitespace': 'no word: open question Q6',
  'enum-member': "an enum member's value, in the type file harness/lint-rules LINT-08 puts the enum: open question Q10",
  'env-var-or-caps-key': "the seam that reads it: its owner's *.constant.*",
  'error-code': "the domain's service block's *.constant.*, or the core package's errors",
  'error-message': "the owner's *.constant.*",
  'event-name': "the owner's *.constant.*",
  'framework-static-export': 'framework-forced literal: open question Q5',
  'http-header-or-method': "the seam's *.constant.*: its owner's",
  'i18n-key-untyped': 'a typed key: a *.constant.* satisfying Record<string, TranslationKeyType>, or the owner of what it names',
  'jsx-prop': "the rendered block's exported constant object; a screen's own value in its *.constant.ts",
  'jsx-text': 'the catalog through t(), or the block\'s *.constant.* for a glyph',
  'local-const': "the owner's *.constant.*",
  'log-message': "the owner's *.constant.*",
  'module-const-outside-constant': 'the sibling *.constant.* of the same owner',
  'object-value': "the owner's *.constant.*",
  other: "the owner's *.constant.*",
  'quoted-key': "the owner's *.constant.* (a computed key from a constant)",
  'return-value': "the owner's *.constant.* (a builder for a format)",
  'route-path': "the home the literals contract names for routes; with none, the owner's *.constant.*",
  'storage-key': "the seam that persists it: its owner's *.constant.*",
  'switch-case': 'the enum or const object of the value switched on, in its owner',
  'tagged-template': "the owner's *.constant.*",
  'type-literal-outside-type-file': 'the sibling *.type.* (code-standards §3.1)',
  'typeof-comparison': 'TypeScript-forced literal: open question Q5',
  url: "the seam's *.constant.* or the env"
}

const STORAGE_CALLS = new Set(['getItem', 'setItem', 'removeItem', 'getItemAsync', 'setItemAsync', 'deleteItemAsync', 'mergeItem'])
const EVENT_CALLS = new Set(['addEventListener', 'removeEventListener', 'addListener', 'on', 'off', 'once', 'emit', 'dispatchEvent'])
const LOG_OBJECTS = new Set(['console', 'hostConsole', 'logger'])
const HEADER_CALLS = new Set(['get', 'set', 'has', 'append', 'delete'])
const CLASS_HELPERS = new Set(['cn', 'clsx', 'twMerge', 'tv', 'cva', 'classNames'])
const MODULE_CALLS = new Set(['require', 'mock', 'doMock', 'unmock', 'importActual', 'importMock', 'requireActual'])
const ROUTER_CALLS = new Set(['push', 'redirect', 'permanentRedirect', 'navigate', 'prefetch', 'revalidatePath'])
const ROUTE_SEGMENT_EXPORTS = new Set(['config', 'dynamic', 'dynamicParams', 'revalidate', 'fetchCache', 'runtime', 'preferredRegion', 'maxDuration'])
const COMPARISON = new Set([ts.SyntaxKind.EqualsEqualsEqualsToken, ts.SyntaxKind.ExclamationEqualsEqualsToken, ts.SyntaxKind.EqualsEqualsToken, ts.SyntaxKind.ExclamationEqualsToken])
const FALLBACK = new Set([ts.SyntaxKind.QuestionQuestionToken, ts.SyntaxKind.BarBarToken])
const CSS_PROPERTIES = new Set(['position', 'display', 'alignItems', 'alignSelf', 'justifyContent', 'flexDirection', 'flexWrap', 'width', 'height', 'maxWidth', 'minWidth', 'maxHeight', 'minHeight', 'textAlign', 'overflow', 'fontWeight', 'fontFamily', 'resizeMode', 'objectFit', 'pointerEvents', 'top', 'left', 'right', 'bottom', 'transform', 'aspectRatio'])

const ROUTE_PATH = /^\/[\w\-/[\]().:]*$/u
const URL = /^[a-z][a-z0-9+.-]*:\/\//iu
const CAPS_KEY = /^[A-Z][A-Z0-9]*(_[A-Z0-9]+)+$/u
const DOTTED_KEY = /^[a-z][A-Za-z0-9]*(\.[A-Za-z0-9_]+)+$/u
const MIME = /^[a-z]+\/[a-z0-9.+-]+$/u

const toPosix = (path) => path.replaceAll('\\', '/')

const walk = ({ dir, files }) => {
  readdirSync(dir).forEach((entry) => {
    if (IGNORED_DIRS.has(entry)) return
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) return walk({ dir: full, files })
    const rel = toPosix(relative(ROOT, full))
    if (!SOURCE_EXTENSIONS.test(entry) || DECLARATION.test(entry) || GENERATED.has(rel)) return
    if (TEST_FILE.test(entry) || TEST_SEGMENTS.some((seg) => `/${rel}`.includes(seg))) return
    files.push(rel)
  })
  return files
}

const sourceRoots = () =>
  ['apps', 'packages'].flatMap((top) =>
    readdirSync(join(ROOT, top))
      .map((name) => join(ROOT, top, name, 'src'))
      .filter((dir) => existsSync(dir))
  )


const calleeOf = ({ call }) => {
  const callee = call.expression
  if (ts.isIdentifier(callee)) return { name: callee.text, object: null }
  if (callee.kind === ts.SyntaxKind.ImportKeyword) return { name: 'import', object: null }
  if (!ts.isPropertyAccessExpression(callee)) return { name: null, object: null }
  const target = callee.expression
  const object = ts.isIdentifier(target) ? target.text : ts.isPropertyAccessExpression(target) ? target.name.text : null
  return { name: callee.name.text, object }
}

const isDirective = ({ node }) =>
  ts.isExpressionStatement(node.parent) &&
  (ts.isSourceFile(node.parent.parent) || ts.isBlock(node.parent.parent)) &&
  /^use [a-z]+$/u.test(node.text)

const inside = ({ node, test }) => {
  let current = node.parent
  while (current && !ts.isSourceFile(current)) {
    if (test(current)) return current
    current = current.parent
  }
  return null
}

const isTypePosition = ({ node }) =>
  inside({ node, test: (current) => ts.isTypeNode(current) && !ts.isExpressionWithTypeArguments(current) }) !== null

const isRouteSegmentExport = ({ file, node }) => {
  if (!/^apps\/[^/]+\/src\/(app\/|middleware\.ts$)/u.test(file)) return false
  const declaration = inside({ node, test: (current) => ts.isVariableDeclaration(current) })
  const statement = declaration?.parent?.parent
  return Boolean(
    declaration && ts.isIdentifier(declaration.name) && ROUTE_SEGMENT_EXPORTS.has(declaration.name.text) &&
      statement && ts.isVariableStatement(statement) && ts.isSourceFile(statement.parent) &&
      statement.modifiers?.some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword)
  )
}

const keyOf = ({ name }) => (name && (ts.isIdentifier(name) || ts.isStringLiteral(name)) ? name.text : null)

// The key of the one object the translator takes, `t({ key: '…' })`
// (ITranslateParams of packages/i18n, shaped by harness/lint-rules LINT-09).
const isTranslatorKey = ({ node }) => {
  const property = node.parent
  if (!ts.isPropertyAssignment(property) || property.initializer !== node || keyOf({ name: property.name }) !== 'key') return false
  const call = property.parent.parent
  return ts.isCallExpression(call) && call.arguments[0] === property.parent && calleeOf({ call }).name === 't'
}

const classifyCall = ({ node, parent, text }) => {
  const { name, object } = ts.isCallExpression(parent) ? calleeOf({ call: parent }) : { name: parent.expression.getText(), object: null }
  if (ts.isNewExpression(parent)) return /Error$/u.test(name) ? { detail: name, kind: 'error-message' } : { detail: `new ${name}`, kind: 'call-argument' }
  if (LOG_OBJECTS.has(object)) return { detail: `${object}.${name}`, kind: 'log-message' }
  if (STORAGE_CALLS.has(name)) return { detail: name, kind: 'storage-key' }
  if (EVENT_CALLS.has(name)) return { detail: name, kind: 'event-name' }
  if (ROUTER_CALLS.has(name) || ROUTE_PATH.test(text)) return { detail: name, kind: 'route-path' }
  if (object === 'headers' || (HEADER_CALLS.has(name) && /^[A-Za-z]+(-[A-Za-z]+)+$/u.test(text))) return { detail: `${object}.${name}`, kind: 'http-header-or-method' }
  if (object === 'env' || CAPS_KEY.test(text)) return { detail: `${object}.${name}`, kind: 'env-var-or-caps-key' }
  if (CLASS_HELPERS.has(name)) return { detail: name, kind: 'class-string' }
  return parent.arguments?.[0] === node && name === 't' ? null : { detail: name, kind: 'call-argument' }
}

// The kinds in order: what the rule allows, the framework- and
// TypeScript-forced literals, then what decides a constant's name and owner,
// then the syntactic rest.
const classify = ({ file, node, text }) => {
  const parent = node.parent
  if (ts.isImportDeclaration(parent) || ts.isExportDeclaration(parent) || ts.isExternalModuleReference(parent) || ts.isModuleDeclaration(parent)) return { kind: 'allowed:module-specifier' }
  if (ts.isLiteralTypeNode(parent) && ts.isImportTypeNode(parent.parent)) return { kind: 'allowed:module-specifier' }
  if (ts.isCallExpression(parent) && parent.arguments[0] === node) {
    const { name } = calleeOf({ call: parent })
    if (name === 'import' || MODULE_CALLS.has(name)) return { kind: 'allowed:module-specifier' }
    if (name === 't') return { kind: 'allowed:translation-key' }
  }
  if (isTranslatorKey({ node })) return { kind: 'allowed:translation-key' }
  if (CONSTANT_FILE.test(file)) return { kind: 'allowed:constant-file' }
  if (STYLE_FILE.test(file)) return { kind: 'allowed:style-file' }
  // A quoted member name of an interface or a type literal is a type too.
  const typeName = ts.isPropertySignature(parent) && parent.name === node
  if (isTypePosition({ node }) || typeName) return TYPE_FILE.test(file) ? { kind: 'allowed:type-file-literal-type' } : { kind: 'type-literal-outside-type-file' }
  // An enum is a type that holds values; harness/lint-rules LINT-08 puts it
  // in the type file, which LIT-05 holds to literal types: question Q10.
  if (ts.isEnumMember(parent) && parent.initializer === node) return { kind: 'enum-member' }
  if (isDirective({ node })) return { detail: text, kind: 'directive' }
  if (isRouteSegmentExport({ file, node })) return { kind: 'framework-static-export' }
  if (text.trim() === '') return { detail: JSON.stringify(text), kind: 'empty-or-whitespace' }
  if (ts.isJsxText(node)) return { kind: 'jsx-text' }

  const holder = ts.isJsxExpression(parent) ? parent.parent : parent
  if (ts.isJsxAttribute(holder)) {
    const attribute = holder.name.getText()
    const element = holder.parent.parent.tagName.getText()
    if (attribute === 'className' || attribute === 'class') return { detail: attribute, kind: 'class-string' }
    return { detail: /^[a-z]/u.test(element) ? `${attribute} on <${element}>` : attribute, kind: 'jsx-prop' }
  }
  if (ts.isPropertyAssignment(parent) && keyOf({ name: parent.name }) === 'className') return { detail: 'className', kind: 'class-string' }
  if (ts.isBinaryExpression(parent) && COMPARISON.has(parent.operatorToken.kind)) {
    const other = parent.left === node ? parent.right : parent.left
    return ts.isTypeOfExpression(other) ? { detail: text, kind: 'typeof-comparison' } : { kind: 'comparison' }
  }
  if (ts.isCaseClause(parent)) return { kind: 'switch-case' }
  if (ts.isCallExpression(parent) || ts.isNewExpression(parent)) {
    const call = classifyCall({ node, parent, text })
    if (call) return call
  }
  if (ts.isElementAccessExpression(parent) && parent.argumentExpression === node) {
    return parent.expression.getText().endsWith('env') ? { detail: 'env[...]', kind: 'env-var-or-caps-key' } : { kind: 'element-access-key' }
  }
  if (URL.test(text)) return { kind: 'url' }
  if (ROUTE_PATH.test(text)) return { detail: 'value', kind: 'route-path' }
  if (CAPS_KEY.test(text)) return { detail: 'value', kind: 'env-var-or-caps-key' }
  if (MIME.test(text)) return { detail: 'mime', kind: 'http-header-or-method' }
  if (DOTTED_KEY.test(text)) return { kind: 'i18n-key-untyped' }
  if (ts.isPropertyAssignment(parent) && parent.name === node) return { kind: 'quoted-key' }
  if (ts.isPropertyAssignment(parent)) {
    const key = keyOf({ name: parent.name })
    if (key === 'code' || key === 'errorCode') return { detail: key, kind: 'error-code' }
    if (['method', 'credentials', 'cache', 'mode'].includes(key)) return { detail: key, kind: 'http-header-or-method' }
    return CSS_PROPERTIES.has(key) ? { detail: key, kind: 'css-value' } : { detail: key, kind: 'object-value' }
  }
  if (ts.isParameter(parent) || ts.isBindingElement(parent) || (ts.isBinaryExpression(parent) && FALLBACK.has(parent.operatorToken.kind))) return { kind: 'default-value' }
  if (ts.isVariableDeclaration(parent)) return ts.isSourceFile(parent.parent.parent.parent) ? { kind: 'module-const-outside-constant' } : { kind: 'local-const' }
  if (ts.isArrayLiteralExpression(parent)) return { kind: 'array-element' }
  if (ts.isReturnStatement(parent) || ts.isArrowFunction(parent)) return { kind: 'return-value' }
  if (ts.isConditionalExpression(parent) || ts.isBinaryExpression(parent) || ts.isTemplateSpan(parent)) return { kind: 'conditional-or-concat' }
  if (ts.isTaggedTemplateExpression(parent)) return { kind: 'tagged-template' }
  return { detail: ts.SyntaxKind[parent.kind], kind: 'other' }
}

const templateText = ({ node }) => [node.head.text, ...node.templateSpans.map((span) => span.literal.text)]

// Every literal of one source text, classified as a file at `file` holds it.
export const classifySource = ({ file, source }) => {
  const scriptKind = /x$/u.test(file) ? ts.ScriptKind.TSX : ts.ScriptKind.TS
  const sourceFile = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, scriptKind)
  const found = []
  const record = ({ node, text }) => {
    const { line } = sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile))
    found.push({ ...classify({ file, node, text }), file, line: line + 1, owner: ownerOf({ file }), value: text })
  }
  const visit = (node) => {
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) record({ node, text: node.text })
    if (ts.isTemplateExpression(node) && templateText({ node }).some((part) => part !== '')) record({ node, text: templateText({ node }).join('${…}') })
    if (ts.isJsxText(node) && node.text.trim() !== '') record({ node, text: node.text.trim() })
    ts.forEachChild(node, visit)
  }
  visit(sourceFile)
  return found
}

const censusOf = ({ file }) => classifySource({ file, source: readFileSync(join(ROOT, file), 'utf8') })

const groupBy = ({ items, key }) =>
  items.reduce((groups, item) => groups.set(key(item), [...(groups.get(key(item)) ?? []), item]), new Map())

const ranked = ({ items, key, top }) =>
  [...groupBy({ items, key })].sort((a, b) => b[1].length - a[1].length).slice(0, top)

const isAllowed = ({ kind }) => kind.startsWith('allowed:')

const report = ({ files, literals }) => {
  const findings = literals.filter((item) => !isAllowed(item))
  const lines = [
    `Census: ${literals.length} string literals in ${files.length} non-test source files; ${findings.length} the rule would refuse.`,
    '',
    '| Kind | Literals | Files | Where its constant lives | Top owners (literals) | Top details |',
    '| ---- | -------- | ----- | ------------------------ | --------------------- | ----------- |'
  ]
  ranked({ items: literals, key: (item) => item.kind, top: Infinity }).forEach(([kind, items]) => {
    const fileCount = new Set(items.map((item) => item.file)).size
    const owners = isAllowed({ kind }) ? [] : ranked({ items, key: (item) => item.owner, top: 3 })
    const details = ranked({ items: items.filter((item) => item.detail), key: (item) => item.detail, top: 6 })
    lines.push(
      `| ${kind} | ${items.length} | ${fileCount} | ${KINDS[kind]} | ${owners.map(([owner, list]) => `\`${owner}\` (${list.length})`).join('<br>')} | ${details.map(([detail, list]) => `${detail} ${list.length}`).join(', ')} |`
    )
  })
  // A prop value or a default belongs to the block that takes it, and an
  // open question's kinds wait on the owner: neither is a shared candidate.
  const OWNED_BY_THE_BLOCK = new Set(['jsx-prop', 'default-value', 'directive', 'typeof-comparison', 'empty-or-whitespace', 'framework-static-export'])
  const byScope = ({ owner }) => owner.split('/').slice(0, 2).join('/')
  const shared = [
    ...groupBy({ items: findings.filter((item) => !OWNED_BY_THE_BLOCK.has(item.kind)), key: (item) => `${byScope(item)} ${JSON.stringify(item.value)}` })
  ].filter(([, items]) => new Set(items.map((item) => item.owner)).size > 1)
  lines.push(
    '',
    `Values outside props and defaults refused in two or more owners of one app or package (a shared constant: the contract's layer of constants, or the package's): ${shared.length}.`,
    ...shared.slice(0, 15).map(([value, items]) => `- ${value}: ${new Set(items.map((item) => item.owner)).size} owners`)
  )
  return lines.join('\n')
}

const run = () => {
  const OPTIONS = readOptions()
  const files = sourceRoots().flatMap((dir) => walk({ dir, files: [] }))
  const literals = files.flatMap((file) => censusOf({ file }))
  if (OPTIONS.json) stdout.write(`${JSON.stringify({ files: files.length, literals }, null, 2)}\n`)
  else if (OPTIONS.kind) literals.filter((item) => item.kind === OPTIONS.kind).forEach((item) => stdout.write(`${item.file}:${item.line}\t${item.detail ?? ''}\t${JSON.stringify(item.value)}\n`))
  else stdout.write(`${report({ files, literals })}\n`)
}

// Run as a script; imported by its test, it only exports the classifier.
if (argv[1] && pathToFileURL(argv[1]).href === import.meta.url) run()
