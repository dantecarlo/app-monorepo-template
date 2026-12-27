// ---------------------------------------------------------------------------
// The literal classifier (harness/literals LIT-01 to LIT-12, LIT-18): one pure
// reading of a literal's place, shared by local/no-magic-value and
// scripts/report-literals.mjs, so the report cannot count a literal one way and
// the rule judge it another. It reads no type information.
//
// `classifyLiteral` returns `null` when the literal passes, or when another
// rule owns it (a raw colour, LIT-13; copy, LIT-14; a literal handed over,
// LIT-29), and `{ kind }` when local/no-magic-value refuses it. `literalFileScope`
// says first whether a file is judged at all.
// ---------------------------------------------------------------------------

import { aria } from 'aria-query'

import { wrapperStandOf } from './constant-classifier.detect.mjs'
import {
  isConstantFile,
  isFrameworkName,
  isTestFile
} from './constant-rules.detect.mjs'
import {
  APP_SOURCE,
  ARIA_CLOSED_TYPES,
  ARIA_PREFIX,
  CAPS_KEY,
  CLASS_ATTRIBUTE,
  CLASS_HELPERS,
  COMPARISON_OPERATORS,
  CSS_PROPERTIES,
  DOTTED_KEY,
  ENV_OBJECTS,
  ERROR_CODE_PROPERTY,
  ERROR_CONSTRUCTOR,
  EVENT_CALLS,
  FALLBACK_OPERATORS,
  FONT_LOADER_MODULE,
  HEADER_CALLS,
  HEADER_OBJECTS,
  JSX_SPACE,
  LITERAL_KIND,
  LOG_OBJECTS,
  MINUS_OPERATOR,
  MODULE_FUNCTIONS,
  MODULE_METHODS,
  MODULE_OBJECTS,
  NUMBER_PASSES,
  OPTION_HOLDERS,
  PLATFORM_VOCABULARY,
  READS_AS_COPY,
  ROLE_ATTRIBUTES,
  ROUTE_PATH_TEXT,
  ROUTER_CALLS,
  ROUTER_OBJECT,
  SEPARATOR_TEXT,
  STATIC_FRAMEWORK_EXPORTS,
  STORAGE_CALLS,
  STYLE_FILE,
  SUBSTITUTION,
  TEMPLATE_NODES,
  TEMPLATE_TYPE_NODE,
  TRANSLATE_FUNCTION,
  TRANSLATION_KEY_PROPERTY,
  TYPEOF_OPERATOR,
  UI_COPY_NAME,
  UI_TEXT_ATTRIBUTES,
  URL_TEXT,
  VIEW_FILE,
  WORD
} from './literal.constant.mjs'
import { COLOR_ATTRIBUTE_RE } from './style-positioning.constant.mjs'
import { isRawColor } from './style-positioning.detect.mjs'
import { isTypeFile } from './type-placement.detect.mjs'

const toPosix = ({ path }) => path.replaceAll('\\', '/')

// Every attribute aria-query lists, whose name a block destructures as a
// quoted key (LIT-10).
const ariaAttributes = new Set(aria.keys())

// The aria-* attributes whose value type is a closed vocabulary (LIT-10).
const closedAriaAttributes = new Set(
  [...aria.entries()]
    .filter(([, { type }]) => ARIA_CLOSED_TYPES.has(type))
    .map(([name]) => name)
)

// ---------------------------------------------------------------------------
// The file
// ---------------------------------------------------------------------------

// Whether local/no-magic-value judges the file at `path` at all: not a test
// (LIT-08), not a constant, style or declaration file (LIT-04, LIT-06) and not
// the token source (LIT-06).
export const literalFileScope = ({ contract, path }) => {
  const file = toPosix({ path })
  return !(
    isTestFile({ path: file }) ||
    isConstantFile({ path: file }) ||
    file.includes(`/${contract.tokenSource}/`) ||
    file.startsWith(`${contract.tokenSource}/`)
  )
}

// ---------------------------------------------------------------------------
// The literal itself
// ---------------------------------------------------------------------------

// The text a literal holds: a string, a template's text parts, a JSX text.
export const textOf = ({ node }) => {
  if (TEMPLATE_NODES.has(node.type)) {
    return node.quasis.map(({ value }) => value.cooked ?? '').join(SUBSTITUTION)
  }
  if (node.type === 'JSXText') return node.value.trim()
  return typeof node.value === 'string' ? node.value : null
}

const templateText = ({ node }) =>
  TEMPLATE_NODES.has(node.type)
    ? node.quasis.map(({ value }) => value.cooked ?? '').join('')
    : textOf({ node })

// The node a literal stands as: a negative number stands as its unary minus.
const standOf = ({ node }) =>
  node.parent?.type === 'UnaryExpression' &&
  node.parent.operator === MINUS_OPERATOR &&
  typeof node.value === 'number'
    ? node.parent
    : node

const numberOf = ({ node }) =>
  standOf({ node }) === node ? node.value : -node.value

// ---------------------------------------------------------------------------
// The contexts that pass a literal
// ---------------------------------------------------------------------------

const calleeName = ({ call }) =>
  call.callee.type === 'MemberExpression'
    ? call.callee.property.name
    : call.callee.name

// The name of the object a call is made on: an identifier, or the last member
// of a chain, as `headers` of `request.headers.get(…)`.
const calleeObject = ({ call }) => {
  if (call.callee.type !== 'MemberExpression') return null
  const { object } = call.callee
  if (object.type === 'Identifier') return object.name
  return object.type === 'MemberExpression' && !object.computed
    ? object.property.name
    : null
}

// LIT-03 — the specifier of an import, an export, an import() or a module call.
const isModuleSpecifier = ({ node, parent }) => {
  if (
    ['ExportAllDeclaration', 'ExportNamedDeclaration', 'ImportDeclaration'].includes(
      parent.type
    )
  ) {
    return parent.source === node
  }
  if (parent.type === 'ImportExpression') return parent.source === node
  if (parent.type === 'TSModuleDeclaration') return parent.id === node
  if (parent.type === 'TSExternalModuleReference') return true
  if (parent.type === 'TSImportType') return true
  if (parent.type === 'TSLiteralType') return parent.parent?.type === 'TSImportType'
  if (parent.type !== 'CallExpression' || parent.arguments[0] !== node) return false
  return parent.callee.type === 'Identifier'
    ? MODULE_FUNCTIONS.has(parent.callee.name)
    : MODULE_OBJECTS.has(calleeObject({ call: parent })) &&
        MODULE_METHODS.has(calleeName({ call: parent }))
}

// A literal type, or the quoted name of a member of an interface or a type.
const isTypePosition = ({ node, parent }) =>
  parent.type === 'TSLiteralType' ||
  (parent.type === 'TSPropertySignature' && parent.key === node)

const isTypeIndex = ({ parent }) =>
  parent.type === 'TSLiteralType' &&
  parent.parent?.type === 'TSIndexedAccessType' &&
  parent.parent.indexType === parent

const variableOf = ({ name, scope }) =>
  scope ? (scope.set.get(name) ?? variableOf({ name, scope: scope.upper })) : null

const importSourceOf = ({ name, scope }) => {
  const definition = variableOf({ name, scope })?.defs[0]
  return definition?.type === 'ImportBinding'
    ? definition.parent.source.value
    : null
}

const unwrapAwait = ({ node }) =>
  node?.type === 'AwaitExpression' ? node.argument : node

// Whether `call` returns the translator of the seam: a call of a function
// imported from it.
const isSeamCall = ({ call, scope, seam }) =>
  call?.type === 'CallExpression' &&
  call.callee.type === 'Identifier' &&
  (importSourceOf({ name: call.callee.name, scope }) ?? '').startsWith(seam)

// Whether the binding `name` holds the seam's translator, or its `t`.
const holdsTranslator = ({ name, scope, seam }) => {
  const definition = variableOf({ name, scope })?.defs[0]
  if (definition?.type !== 'Variable') return false
  return isSeamCall({ call: unwrapAwait({ node: definition.node.init }), scope, seam })
}

// LIT-07 — the `key` of the one object the seam's `t` takes.
const isTranslatorKey = ({ node, parent, scope, seam }) => {
  if (
    parent.type !== 'Property' ||
    parent.value !== node ||
    parent.key.name !== TRANSLATION_KEY_PROPERTY
  ) {
    return false
  }
  const call = parent.parent.parent
  if (call?.type !== 'CallExpression' || call.arguments[0] !== parent.parent) {
    return false
  }
  if (call.callee.type === 'Identifier') {
    return (
      call.callee.name === TRANSLATE_FUNCTION &&
      holdsTranslator({ name: call.callee.name, scope, seam })
    )
  }
  return (
    calleeName({ call }) === TRANSLATE_FUNCTION &&
    call.callee.object.type === 'Identifier' &&
    holdsTranslator({ name: call.callee.object.name, scope, seam })
  )
}

// The module-scope declarator a literal sits in, with its export, if any.
const moduleDeclaratorOf = ({ node }) => {
  const declarator = node.parent?.type === 'VariableDeclarator' ? node.parent : null
  if (declarator) {
    const declaration = declarator.parent
    const holder = declaration.parent
    return holder?.type === 'Program' || holder?.type === 'ExportNamedDeclaration'
      ? declarator
      : null
  }
  return node.parent ? moduleDeclaratorOf({ node: node.parent }) : null
}

// LIT-09 — a value Next.js reads before the module runs.
const isStaticFrameworkExport = ({ node, path, program }) => {
  const declarator = moduleDeclaratorOf({ node })
  const name = declarator?.id.type === 'Identifier' ? declarator.id.name : null
  return (
    name !== null &&
    STATIC_FRAMEWORK_EXPORTS.has(name) &&
    isFrameworkName({ name, path, program })
  )
}

// LIT-09 — an option of a call of a loader imported from next/font/*, which
// Next's compiler refuses as anything but a written literal.
const fontLoaderNames = ({ program }) =>
  new Set(
    program.body
      .filter(
        (statement) =>
          statement.type === 'ImportDeclaration' &&
          FONT_LOADER_MODULE.test(String(statement.source.value))
      )
      .flatMap(({ specifiers }) => specifiers.map(({ local }) => local.name))
  )

const optionCallOf = ({ node }) => {
  const holder = node.parent
  if (holder && OPTION_HOLDERS.has(holder.type)) {
    return holder.type === 'Property' && holder.key === node ? null : optionCallOf({ node: holder })
  }
  return holder?.type === 'CallExpression' && holder.arguments.includes(node) ? holder : null
}

const isFontLoaderOption = ({ node, program }) => {
  const call = optionCallOf({ node })
  return (
    call !== null &&
    call.callee.type === 'Identifier' &&
    fontLoaderNames({ program }).has(call.callee.name)
  )
}

// LIT-10 — a quoted key naming an attribute aria-query lists.
const isAriaKey = ({ node, parent, text }) =>
  parent.type === 'Property' &&
  parent.key === node &&
  !parent.computed &&
  ariaAttributes.has(text)

const isTypeofComparison = ({ parent, stand }) => {
  if (parent.type !== 'BinaryExpression' || !COMPARISON_OPERATORS.has(parent.operator)) {
    return false
  }
  const other = parent.left === stand ? parent.right : parent.left
  return other.type === 'UnaryExpression' && other.operator === TYPEOF_OPERATOR
}

const isJsxChild = ({ parent }) =>
  parent.type === 'JSXExpressionContainer' &&
  ['JSXElement', 'JSXFragment'].includes(parent.parent?.type)

const attributeOf = ({ parent }) => {
  const holder = parent.type === 'JSXExpressionContainer' ? parent.parent : parent
  return holder?.type === 'JSXAttribute' ? holder : null
}

// The expression a literal is the value of: a branch of a condition, or the
// operand a logical expression falls back to, gives its value to the whole.
const valueStandOf = ({ stand }) => {
  const holder = stand.parent
  const isBranch =
    holder?.type === 'ConditionalExpression' && holder.test !== stand
  const isFallback = holder?.type === 'LogicalExpression' && holder.right === stand
  return isBranch || isFallback ? valueStandOf({ stand: holder }) : stand
}

const attributeName = ({ attribute }) =>
  attribute.name.type === 'JSXIdentifier' ? attribute.name.name : null

// LIT-10, LIT-11 — a token of a vocabulary the platform closes.
const isPlatformToken = ({ attribute, text }) => {
  const name = attributeName({ attribute })
  if (ROLE_ATTRIBUTES.has(name)) return true
  if (name?.startsWith(ARIA_PREFIX)) return closedAriaAttributes.has(name)
  return Object.hasOwn(PLATFORM_VOCABULARY, name)
    ? PLATFORM_VOCABULARY[name].includes(text)
    : false
}

// ---------------------------------------------------------------------------
// Copy (LIT-14): what local/no-ui-literal reports, which this rule leaves.
// ---------------------------------------------------------------------------

const hasWord = ({ text }) => text !== null && WORD.test(text)

const readsAsCopy = ({ text }) => text !== null && READS_AS_COPY.test(text.trim())

const declaredNameOf = ({ node, parent }) => {
  if (parent.type === 'AssignmentPattern' && parent.right === node) {
    return parent.left.type === 'Identifier' ? parent.left.name : null
  }
  if (parent.type === 'Property' && parent.value === node) {
    return parent.key.name ?? parent.key.value ?? null
  }
  if (parent.type === 'VariableDeclarator' && parent.init === node) {
    return parent.id.type === 'Identifier' ? parent.id.name : null
  }
  return null
}

// Whether the file is judged for copy: a view of an app, or a file of the
// layer the literals contract names for copy defaults.
export const copyScope = ({ copyFolder, path }) => {
  const match = APP_SOURCE.exec(toPosix({ path }))
  if (!match || isTestFile({ path }) || STYLE_FILE.test(toPosix({ path }))) {
    return { inCopyLayer: false, judged: false }
  }
  const inCopyLayer = copyFolder !== null && match[1].startsWith(`${copyFolder}/`)
  return { inCopyLayer, judged: VIEW_FILE.test(path) || inCopyLayer }
}

// Whether local/no-ui-literal reports this literal (LIT-14). It is judged
// where its outermost wrapper stands, so `as`, `satisfies` and parentheses
// change no owner (LIT-20).
export const isCopy = ({ inCopyLayer, node }) => {
  const stand = wrapperStandOf({ node })
  const parent = stand.parent
  const text = templateText({ node })
  if (node.type === 'JSXText' || isJsxChild({ parent })) return hasWord({ text })
  const attribute = attributeOf({ parent })
  if (attribute && UI_TEXT_ATTRIBUTES.has(attributeName({ attribute }))) {
    return hasWord({ text })
  }
  const name = inCopyLayer ? declaredNameOf({ node: stand, parent }) : null
  return name !== null && UI_COPY_NAME.test(name) && readsAsCopy({ text }) && hasWord({ text })
}

// ---------------------------------------------------------------------------
// The kinds of a refused literal
// ---------------------------------------------------------------------------

const isSeparator = ({ node, text }) =>
  text !== null &&
  text !== '/' &&
  SEPARATOR_TEXT.test(templateText({ node }))

const attributeKind = ({ attribute }) => {
  const name = attributeName({ attribute })
  if (name === CLASS_ATTRIBUTE) return LITERAL_KIND.CLASS_STRING
  if (COLOR_ATTRIBUTE_RE.test(name ?? '')) return LITERAL_KIND.CSS_VALUE
  return LITERAL_KIND.JSX_PROP
}

const isStorageObject = ({ object }) => {
  const call = object.parent
  return (
    call?.type === 'CallExpression' &&
    call.arguments[0] === object &&
    STORAGE_CALLS.has(calleeName({ call }))
  )
}

const propertyKind = ({ parent, text }) => {
  const key = parent.key.name ?? parent.key.value
  if (CSS_PROPERTIES.has(key)) return LITERAL_KIND.CSS_VALUE
  if (key === ERROR_CODE_PROPERTY && CAPS_KEY.test(text ?? '')) return LITERAL_KIND.ERROR_CODE
  if (key === TRANSLATION_KEY_PROPERTY && isStorageObject({ object: parent.parent })) {
    return LITERAL_KIND.STORAGE_KEY
  }
  if (DOTTED_KEY.test(text ?? '')) return LITERAL_KIND.I18N_KEY_UNTYPED
  return LITERAL_KIND.OBJECT_VALUE
}

const callKind = ({ parent, text }) => {
  if (parent.type === 'NewExpression') {
    return ERROR_CONSTRUCTOR.test(parent.callee.name ?? '')
      ? LITERAL_KIND.ERROR_MESSAGE
      : LITERAL_KIND.CALL_ARGUMENT
  }
  const name = calleeName({ call: parent })
  const object = calleeObject({ call: parent })
  if (LOG_OBJECTS.has(object)) return LITERAL_KIND.LOG_MESSAGE
  if (STORAGE_CALLS.has(name)) return LITERAL_KIND.STORAGE_KEY
  if (EVENT_CALLS.has(name)) return LITERAL_KIND.EVENT_NAME
  // A route is path-shaped, or the argument of a navigation on a router; a
  // `replace` of a string is no navigation.
  const isRouterCall = ROUTER_CALLS.has(name) && ROUTER_OBJECT.test(object ?? '')
  if (isRouterCall || ROUTE_PATH_TEXT.test(text ?? '')) return LITERAL_KIND.ROUTE_PATH
  if (HEADER_OBJECTS.has(object) && HEADER_CALLS.has(name)) {
    return LITERAL_KIND.HTTP_HEADER_OR_METHOD
  }
  if (CLASS_HELPERS.has(name)) return LITERAL_KIND.CLASS_STRING
  return LITERAL_KIND.CALL_ARGUMENT
}

const isEnvAccess = ({ parent }) =>
  parent.object.type === 'MemberExpression' &&
  ENV_OBJECTS.has(parent.object.property.name)

const declaratorKind = ({ parent }) => {
  const holder = parent.parent.parent
  return holder?.type === 'Program' || holder?.type === 'ExportNamedDeclaration'
    ? LITERAL_KIND.MODULE_CONST
    : LITERAL_KIND.LOCAL_CONST
}

// The kind of a string the contexts above did not pass, by its syntax.
const stringKind = ({ node, parent, text }) => {
  const attribute = attributeOf({ parent })
  if (attribute) return attributeKind({ attribute })
  if (node.type === 'JSXText') return LITERAL_KIND.JSX_TEXT
  if (parent.type === 'Property') {
    return parent.value === node
      ? propertyKind({ parent, text })
      : LITERAL_KIND.QUOTED_KEY
  }
  if (parent.type === 'AssignmentPattern') return LITERAL_KIND.DEFAULT_VALUE
  if (parent.type === 'LogicalExpression' && FALLBACK_OPERATORS.has(parent.operator)) {
    return parent.right === node
      ? LITERAL_KIND.DEFAULT_VALUE
      : LITERAL_KIND.CONDITIONAL_OR_CONCAT
  }
  if (parent.type === 'SwitchCase') return LITERAL_KIND.SWITCH_CASE
  if (parent.type === 'BinaryExpression' && COMPARISON_OPERATORS.has(parent.operator)) {
    return LITERAL_KIND.COMPARISON
  }
  if (['CallExpression', 'NewExpression'].includes(parent.type) && parent.callee !== node) {
    return callKind({ parent, text })
  }
  if (parent.type === 'MemberExpression' && parent.computed && parent.property === node) {
    return isEnvAccess({ parent }) || CAPS_KEY.test(text ?? '')
      ? LITERAL_KIND.ENV_VAR_OR_CAPS_KEY
      : LITERAL_KIND.ELEMENT_ACCESS_KEY
  }
  if (parent.type === 'VariableDeclarator') return declaratorKind({ parent })
  if (parent.type === 'ReturnStatement' || parent.type === 'ArrowFunctionExpression') {
    return LITERAL_KIND.RETURN_VALUE
  }
  if (parent.type === 'ArrayExpression') return LITERAL_KIND.ARRAY_ELEMENT
  if (parent.type === 'TaggedTemplateExpression') return LITERAL_KIND.TAGGED_TEMPLATE
  if (
    ['BinaryExpression', 'ConditionalExpression', 'LogicalExpression', 'TemplateLiteral'].includes(
      parent.type
    )
  ) {
    return LITERAL_KIND.CONDITIONAL_OR_CONCAT
  }
  return URL_TEXT.test(text ?? '') ? LITERAL_KIND.URL : LITERAL_KIND.OTHER
}

const refused = ({ kind }) => ({ kind })

// ---------------------------------------------------------------------------
// The classifier
// ---------------------------------------------------------------------------

// `null` when the literal passes or another rule owns it, else `{ kind }`.
// `scope` is ESLint's scope of the literal; `isHandedOver` says whether a
// hand-over takes the literal (LIT-29); `copy` is the file's copy scope.
export const classifyLiteral = ({
  contract,
  copy,
  isHandedOver,
  node,
  path,
  program,
  scope
}) => {
  const stand = standOf({ node })
  const parent = stand.parent
  const text = textOf({ node })
  const isNumber = typeof node.value === 'number'
  if (isModuleSpecifier({ node, parent })) return null
  if (parent.type === 'ExpressionStatement' && parent.directive) return null
  // LIT-20 rows 3 to 5, LIT-29: what a declaration's own rule reports is that
  // rule's, its literal types included.
  if (isHandedOver({ node })) return null
  // LIT-01, LIT-05: a template literal type with text is a literal type; one
  // made only of substitutions holds no value.
  if (node.type === TEMPLATE_TYPE_NODE) {
    if (templateText({ node }) === '' || isTypeFile({ path })) return null
    return refused({ kind: LITERAL_KIND.TYPE_LITERAL_OUTSIDE_TYPE_FILE })
  }
  if (isTypePosition({ node, parent })) {
    if (isTypeIndex({ parent }) || isTypeFile({ path })) return null
    return refused({ kind: LITERAL_KIND.TYPE_LITERAL_OUTSIDE_TYPE_FILE })
  }
  if (parent.type === 'TSEnumMember' && parent.id === node) return null
  // Q10, decided: harness/lint-rules LINT-08 puts every enum in a type file,
  // and the enum is what names its value (LIT-05).
  if (parent.type === 'TSEnumMember' && parent.initializer === stand && isTypeFile({ path })) {
    return null
  }
  if (!isNumber && copy.judged && isCopy({ inCopyLayer: copy.inCopyLayer, node })) return null
  // LIT-13: local/style-token-values owns a raw colour, by its own check.
  if (!isNumber && text !== null && isRawColor({ value: text })) return null
  if (!isNumber && isTranslatorKey({ node, parent, scope, seam: contract.translatorSeam })) {
    return null
  }
  if (isStaticFrameworkExport({ node, path, program })) return null
  if (!isNumber && isFontLoaderOption({ node: stand, program })) return null
  if (!isNumber && isAriaKey({ node, parent, text })) return null
  if (isTypeFile({ path })) return refused({ kind: LITERAL_KIND.RUNTIME_VALUE_IN_TYPE_FILE })
  if (isNumber) {
    if (NUMBER_PASSES.has(numberOf({ node }))) return null
    if (parent.type === 'MemberExpression' && parent.computed && parent.property === stand) {
      return null
    }
    return refused({ kind: LITERAL_KIND.NUMBER })
  }
  if (text === JSX_SPACE && isJsxChild({ parent })) return null
  if (node.type === 'TemplateLiteral' && templateText({ node }) === '') return null
  if (isTypeofComparison({ parent, stand })) return null
  // LIT-10, LIT-11: the value of an attribute, a condition's branch included.
  const attribute = attributeOf({ parent: valueStandOf({ stand }).parent })
  if (attribute && isPlatformToken({ attribute, text })) return null
  if (node.type !== 'JSXText' && isSeparator({ node, text })) {
    return refused({ kind: LITERAL_KIND.SEPARATOR })
  }
  return refused({ kind: stringKind({ node, parent, text }) })
}
