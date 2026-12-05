// ---------------------------------------------------------------------------
// inner-html.detect — decides whether the value a `dangerouslySetInnerHTML`
// receives is built only from literals and constants, for
// local/no-dynamic-inner-html and its RuleTester suite.
//
// React writes `__html` into the page as markup, unescaped, so a value that
// comes from a prop, state, a request or any call is markup an attacker may
// write. The rule therefore judges the shape of the value and fails closed:
// only the shapes below are a constant, and everything else is refused.
//
//   - a literal; a template literal, an operator or a choice between two
//     values (`a ? B : C`, whatever chooses) whose parts are constants;
//   - an array or object literal written in place, every element constant;
//   - `<constant>.join(<constants>)` and `JSON.stringify(<constants>)`, the
//     two calls the template composes its inline scripts with;
//   - a name bound by `const` in the file to a constant; an array or object
//     literal behind a name counts only `as const`, which the compiler keeps
//     from being mutated;
//   - an imported name written ALL_CAPS, a constant by the naming rule of
//     docs/code-standards.md §4, and a member of an enum, local or imported
//     by its {Name}Enum name; the module it comes from is not read;
//   - a member of a constant read by its name or by a constant key.
//
// A parameter, a `let`, a destructured name, a global, any other call and
// any other import are not constants. The rule holds no exception list: a
// legitimate use passes on its own shape.
// ---------------------------------------------------------------------------

const INNER_HTML = 'dangerouslySetInnerHTML'
const ALL_CAPS = /^[A-Z][A-Z\d]*(?:_[A-Z\d]+)*$/u
const ENUM_NAME = /^[A-Z][A-Za-z\d]*Enum$/u
const JOIN = 'join'
const STRINGIFY = 'stringify'
const JSON_GLOBAL = 'JSON'
const CONST_KIND = 'const'
const DELETE = 'delete'

const TYPE_WRAPPERS = new Set([
  'ChainExpression',
  'TSAsExpression',
  'TSNonNullExpression',
  'TSSatisfiesExpression',
  'TSTypeAssertion'
])
const CONTAINERS = new Set(['ArrayExpression', 'ObjectExpression'])
const PAIRS = new Set(['BinaryExpression', 'LogicalExpression'])

const DEFINITION = {
  enum: 'TSEnumName',
  import: 'ImportBinding',
  type: 'Type',
  variable: 'Variable'
}
const NAMESPACE_IMPORT = 'ImportNamespaceSpecifier'

// The expression under any cast, satisfies, non-null assertion or optional
// chain.
const unwrap = (node) =>
  TYPE_WRAPPERS.has(node.type) ? unwrap(node.expression) : node

const isAsConst = (node) =>
  node.type === 'TSAsExpression' &&
  node.typeAnnotation.type === 'TSTypeReference' &&
  node.typeAnnotation.typeName.type === 'Identifier' &&
  node.typeAnnotation.typeName.name === CONST_KIND

// The variable a name resolves to, from the innermost scope out; null for a
// name no scope declares.
const variableOf = ({ node, sourceCode }) => {
  for (
    let scope = sourceCode.getScope(node);
    scope !== null;
    scope = scope.upper
  ) {
    const found = scope.set.get(node.name)
    if (found) return found
  }
  return null
}

// The one value definition of a variable, or null when it has none or
// several (a type of the same name is not a value).
const valueDefinitionOf = ({ variable }) => {
  const values = variable.defs.filter(({ type }) => type !== DEFINITION.type)
  return values.length === 1 ? values[0] : null
}

const isImported = ({ definition }) =>
  definition?.type === DEFINITION.import &&
  definition.node.type !== NAMESPACE_IMPORT

const isEnum = ({ variable }) => {
  const definition = valueDefinitionOf({ variable })
  return (
    definition?.type === DEFINITION.enum ||
    (isImported({ definition }) && ENUM_NAME.test(variable.name))
  )
}

const isNamespace = ({ variable }) => {
  const definition = valueDefinitionOf({ variable })
  return (
    definition?.type === DEFINITION.import &&
    definition.node.type === NAMESPACE_IMPORT
  )
}

const isConstantName = ({ judge, variable }) => {
  const definition = valueDefinitionOf({ variable })
  if (isImported({ definition })) return ALL_CAPS.test(variable.name)
  if (definition?.type !== DEFINITION.variable) return false
  const { id, init } = definition.node
  if (definition.parent.kind !== CONST_KIND) return false
  if (id.type !== 'Identifier' || !init) return false
  if (CONTAINERS.has(unwrap(init).type) && !isAsConst(init)) return false
  return judge({ node: init, variable })
}

const isConstantMember = ({ each, node, sourceCode }) => {
  const key = node.computed
    ? each(node.property)
    : node.property.type === 'Identifier'
  if (!key) return false
  const object = unwrap(node.object)
  const variable =
    object.type === 'Identifier' ? variableOf({ node: object, sourceCode }) : null
  if (variable && isEnum({ variable })) return true
  if (variable && isNamespace({ variable })) {
    return !node.computed && ALL_CAPS.test(node.property.name)
  }
  return each(node.object)
}

const isJsonGlobal = ({ node, sourceCode }) =>
  node.type === 'Identifier' &&
  node.name === JSON_GLOBAL &&
  (variableOf({ node, sourceCode })?.defs.length ?? 0) === 0

const isConstantCall = ({ each, node, sourceCode }) => {
  const callee = unwrap(node.callee)
  if (node.optional || callee.type !== 'MemberExpression') return false
  if (callee.computed || callee.property.type !== 'Identifier') return false
  const constantArguments = node.arguments.every(
    (argument) => argument.type !== 'SpreadElement' && each(argument)
  )
  if (!constantArguments) return false
  if (callee.property.name === JOIN) return each(callee.object)
  return (
    callee.property.name === STRINGIFY &&
    isJsonGlobal({ node: unwrap(callee.object), sourceCode })
  )
}

const isConstantProperty = ({ each, property }) =>
  property.type === 'SpreadElement'
    ? each(property.argument)
    : property.kind === 'init' &&
      !property.method &&
      (!property.computed || each(property.key)) &&
      each(property.value)

// Whether `node` is built only from literals and constants. `seen` holds the
// variables already being judged, so a cycle of names is no constant.
export const isConstantValue = ({ node, seen = new Set(), sourceCode }) => {
  const each = (part) => isConstantValue({ node: part, seen, sourceCode })
  const value = unwrap(node)
  if (value.type === 'Literal') return true
  if (value.type === 'TemplateLiteral') return value.expressions.every(each)
  if (PAIRS.has(value.type)) return each(value.left) && each(value.right)
  if (value.type === 'ConditionalExpression') {
    return each(value.consequent) && each(value.alternate)
  }
  if (value.type === 'UnaryExpression') {
    return value.operator !== DELETE && each(value.argument)
  }
  if (value.type === 'ArrayExpression') {
    return value.elements.every(
      (element) =>
        element === null ||
        each(element.type === 'SpreadElement' ? element.argument : element)
    )
  }
  if (value.type === 'ObjectExpression') {
    return value.properties.every((property) =>
      isConstantProperty({ each, property })
    )
  }
  if (value.type === 'MemberExpression') {
    return isConstantMember({ each, node: value, sourceCode })
  }
  if (value.type === 'CallExpression') {
    return isConstantCall({ each, node: value, sourceCode })
  }
  if (value.type !== 'Identifier') return false
  const variable = variableOf({ node: value, sourceCode })
  if (!variable || seen.has(variable)) return false
  return isConstantName({
    judge: ({ node: init, variable: judged }) =>
      isConstantValue({ node: init, seen: new Set([...seen, judged]), sourceCode }),
    variable
  })
}

const isInnerHtmlKey = ({ key }) =>
  (key.type === 'Identifier' && key.name === INNER_HTML) ||
  (key.type === 'Literal' && key.value === INNER_HTML)

// The value a JSX attribute or an object literal's key hands to
// dangerouslySetInnerHTML, as `{ value }` (null for an attribute with no
// value), or null when the node sets no such prop. A key of a destructuring
// pattern or a type reads the prop and sets nothing.
export const innerHtmlValueOf = ({ node }) => {
  if (node.type === 'JSXAttribute') {
    if (node.name.type !== 'JSXIdentifier' || node.name.name !== INNER_HTML) {
      return null
    }
    const container = node.value
    if (container?.type !== 'JSXExpressionContainer') {
      return { value: container }
    }
    return {
      value:
        container.expression.type === 'JSXEmptyExpression'
          ? null
          : container.expression
    }
  }
  if (node.type !== 'Property' || node.parent.type !== 'ObjectExpression') {
    return null
  }
  return !node.computed && isInnerHtmlKey({ key: node.key })
    ? { value: node.value }
    : null
}
