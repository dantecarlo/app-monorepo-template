// @ts-check
// ---------------------------------------------------------------------------
// style-positioning.detect — the styling pillar, as data.
//
// Shared by the ESLint rules local/style-positions-only and
// local/style-token-values (./index.mjs) and by the allowlist freshness gate
// (scripts/verify-allowlist-freshness.mjs), so the rules and the gate judge a
// file with the same code and the same scope.
//
// Two checks, one per rule:
//   - positions only: outside the component blocks (components/ui/** and a
//     screen's own components/**), a style only positions. A class token's
//     base utility (the part after its variants) is a positioning utility, and
//     a style declaration (a React Native StyleSheet entry, an inline style
//     object) has a positioning property as its key.
//   - token values: in every style file and view of every app, a value comes
//     from the design tokens: no raw colour literal, no Tailwind palette
//     colour, and no arbitrary value (`[…]` or `(…)`) in a class token.
//
// The positioning lists are allowlists: a token or key that is not listed as
// positioning is reported whatever it is, so a styling utility nobody listed
// cannot slip through. The category in a report only names where it belongs.
// ---------------------------------------------------------------------------

import {
  APP_SOURCE_RE,
  CATEGORIES,
  CLASS_KEYS,
  CLASS_NAME_RE,
  CLOSERS,
  COLOR_ATTRIBUTE_RE,
  COLOR_FUNCTION_RE,
  COMPONENT_BLOCK_RE,
  FILE_KIND,
  FRAGMENT_ATTRIBUTES,
  OPENERS,
  PALETTE_COLOR_RE,
  POSITIONING_EXACT,
  POSITIONING_PREFIXES,
  POSITIONING_PROPERTIES,
  POSITIONING_PROPERTY_PREFIXES,
  RAW_HEX_RE,
  SOURCE_PARENTS,
  STYLE_NAME_RE,
  STYLE_SLOT,
  TEST_PATH_RE,
  TYPE_KEYS,
  TYPE_NODES,
  TYPE_WRAPPERS,
  VARIANT_NAME_KEYS,
  VISUAL_PROPERTY_RE,
  WHOLE_COLOR_FUNCTION_RE,
  WORKSPACE_SOURCE_RE
} from './style-positioning.constant.mjs'
import { nodesBelow } from './ast-nodes.detect.mjs'
import { isTestFile } from './constant-rules.detect.mjs'
import { literalsContextFor } from './literals-root.detect.mjs'
export {
  FILE_KIND,
  STYLE_ALLOWLIST_FILE,
  STYLE_RULE
} from './style-positioning.constant.mjs'

// ---------------------------------------------------------------------------
// Scope — which files each check applies to. The rules read it and so does
// the freshness gate, so they cannot disagree about a path.
// ---------------------------------------------------------------------------

// The repository-relative path of an app source file (`apps/<app>/src/…`),
// or null for any other file. Absolute paths and Windows separators are
// accepted: only the part from `apps/` on is kept.
export const toAppSourcePath = ({ filename }) => {
  const match = APP_SOURCE_RE.exec(String(filename).replaceAll('\\', '/'))
  return match ? match[1] : null
}

const fileKindOf = ({ path }) => {
  if (path.endsWith('.style.ts')) return FILE_KIND.STYLE
  if (path.endsWith('.tsx')) return FILE_KIND.VIEW
  return null
}

// `{ kind }` when the token-values check applies to the file, else null.
export const tokenValuesScope = ({ filename }) => {
  const path = toAppSourcePath({ filename })
  if (!path || TEST_PATH_RE.test(path)) return null
  const kind = fileKindOf({ path })
  return kind ? { kind, path } : null
}

// The repository-relative path of a source file of an app or a package
// (`apps/<app>/src/…`, `packages/<package>/src/…`), or null.
const toWorkspaceSourcePath = ({ filename }) => {
  const match = WORKSPACE_SOURCE_RE.exec(String(filename).replaceAll('\\', '/'))
  return match ? match[1] : null
}

// `{ kind }` for local/style-token-values (harness/literals LIT-13): a view or
// a style file of an app, as `tokenValuesScope` says, and every other non-test
// source file of an app or a package outside the token source the literals
// contract names, where a raw colour alone is judged.
export const tokenValuesWideScope = ({ filename, settings }) => {
  const narrow = tokenValuesScope({ filename })
  if (narrow) return narrow
  const path = toWorkspaceSourcePath({ filename })
  if (!path || isTestFile({ path })) return null
  const { contract } = literalsContextFor({ filename, settings })
  return contract && !path.startsWith(`${contract.tokenSource}/`)
    ? { kind: FILE_KIND.SOURCE, path }
    : null
}

// `{ kind }` when the positions-only check applies: a screen, a route entry
// or a container outside the component blocks.
export const positionsOnlyScope = ({ filename }) => {
  const scope = tokenValuesScope({ filename })
  if (!scope || COMPONENT_BLOCK_RE.test(scope.path)) return null
  return scope
}

export const isAllowlisted = ({ allowlist, path, rule }) =>
  allowlist.some((entry) => entry?.path === path && entry?.rule === rule)

// ---------------------------------------------------------------------------
// Class tokens
// ---------------------------------------------------------------------------

const toKebab = ({ name }) =>
  name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)

const isPositioningProperty = ({ property }) =>
  POSITIONING_PROPERTIES.has(property) ||
  POSITIONING_PROPERTY_PREFIXES.some(
    (prefix) => property === prefix || property.startsWith(`${prefix}-`)
  )

const baseUtility = ({ token }) => {
  const { start } = [...token].reduce(
    (scan, char, index) => {
      if (OPENERS.has(char)) return { ...scan, depth: scan.depth + 1 }
      if (CLOSERS.has(char)) return { ...scan, depth: scan.depth - 1 }
      if (char === ':' && scan.depth === 0) {
        return { ...scan, start: index + 1 }
      }
      return scan
    },
    { depth: 0, start: 0 }
  )
  return token
    .slice(start)
    .replace(/^!/, '')
    .replace(/!$/, '')
    .replace(/^-/, '')
}

const isPositioningUtility = ({ base }) => {
  const arbitrary = /^\[([a-z-]+):.+\]$/.exec(base)
  if (arbitrary) return isPositioningProperty({ property: arbitrary[1] })
  if (POSITIONING_EXACT.has(base)) return true
  if (/^(inset-shadow|inset-ring)/.test(base)) return false
  return POSITIONING_PREFIXES.some((prefix) =>
    base.startsWith(`${prefix}-`)
  )
}

const categoryOf = ({ base }) => {
  if (/^\[[a-z-]+:.+\]$/.test(base)) return 'arbitrary-property'
  const match = CATEGORIES.find(([, pattern]) => pattern.test(base))
  return match ? match[0] : 'other'
}

const splitTokens = ({ value }) => value.split(/\s+/).filter(Boolean)

// Every non-positioning token of one class string. A token an expression
// cuts in half (`text-${tone}`) is judged by the half it shows.
const findStylingClassTokens = ({ value }) =>
  splitTokens({ value }).flatMap((token) => {
    const base = baseUtility({ token })
    if (!base || isPositioningUtility({ base })) return []
    return [{ category: categoryOf({ base }), token }]
  })

const isWholeRawColor = ({ value }) =>
  RAW_HEX_RE.test(value.trim()) || WHOLE_COLOR_FUNCTION_RE.test(value.trim())

export const isRawColor = ({ value }) =>
  RAW_HEX_RE.test(value.trim()) ||
  COLOR_FUNCTION_RE.test(value) ||
  splitTokens({ value }).some((token) => RAW_HEX_RE.test(token))

// Every token-value problem of one class string: a raw colour, a palette
// colour or an arbitrary value in the base utility.
const findClassValueProblems = ({ value }) =>
  splitTokens({ value }).flatMap((token) => {
    const base = baseUtility({ token })
    if (!base) return []
    if (RAW_HEX_RE.test(base) || COLOR_FUNCTION_RE.test(base)) {
      return [{ kind: 'rawColor', value: token }]
    }
    if (/[[(]/.test(base)) return [{ kind: 'arbitraryValue', token }]
    if (PALETTE_COLOR_RE.test(base))
      return [{ kind: 'paletteColor', token }]
    return []
  })

// ---------------------------------------------------------------------------
// AST walking
// ---------------------------------------------------------------------------

const keyName = ({ property }) => {
  const key = property.key
  if (!key) return undefined
  if (key.type === 'Identifier') return key.name
  if (key.type === 'Literal') return String(key.value)
  return undefined
}

const childEntries = ({ node }) =>
  Object.entries(node).filter(
    ([key, value]) =>
      key !== 'parent' &&
      !TYPE_KEYS.has(key) &&
      value !== null &&
      typeof value === 'object'
  )

const unwrap = ({ expression }) =>
  TYPE_WRAPPERS.has(expression?.type)
    ? unwrap({ expression: expression.expression })
    : expression

// A style declaration key: a CSS custom property, a positioning property or
// a visual one. Anything else names a style entry or a constant.
const declarationKind = ({ key }) => {
  if (key.startsWith('--')) return 'positioning'
  if (isPositioningProperty({ property: toKebab({ name: key }) }))
    return 'positioning'
  if (VISUAL_PROPERTY_RE.test(key)) return 'visual'
  return null
}

// An object literal of style declarations: every key is a declaration key,
// and a nested object or array value (`shadowOffset`, `transform`) is itself
// made of declarations. A tailwind-variants `variants` map or a StyleSheet
// entry map is not one, so its strings stay class lists.
const styleObjects = new WeakMap()

const isStyleValue = ({ value }) => {
  const node = unwrap({ expression: value })
  if (node?.type === 'ObjectExpression') return isStyleObject({ node })
  if (node?.type === 'ArrayExpression') {
    return node.elements.every((element) =>
      isStyleObject({ node: unwrap({ expression: element }) })
    )
  }
  return true
}

const isStyleObject = ({ node }) => {
  if (node?.type !== 'ObjectExpression') return false
  if (styleObjects.has(node)) return styleObjects.get(node)
  const verdict =
    node.properties.length > 0 &&
    node.properties.every(
      (property) =>
        property.type === 'Property' &&
        !property.computed &&
        keyName({ property }) !== undefined &&
        declarationKind({ key: keyName({ property }) }) !== null &&
        isStyleValue({ value: property.value })
    )
  styleObjects.set(node, verdict)
  return verdict
}

// The value of `defaultVariants: { … }` names variants, and inside
// `compoundVariants: [{ size: 'lg', class: '…' }]` every property but
// `class` is a condition: neither holds a class.
const holdsVariantNames = ({ ancestors, property }) => {
  const name = keyName({ property }) ?? ''
  if (VARIANT_NAME_KEYS.has(name)) return true
  const [object, array, owner] = [...ancestors].reverse()
  return (
    owner?.type === 'Property' &&
    keyName({ property: owner }) === 'compoundVariants' &&
    array?.type === 'ArrayExpression' &&
    object?.type === 'ObjectExpression' &&
    !CLASS_KEYS.has(name)
  )
}

const isContainer = ({ value }) =>
  ['ArrayExpression', 'ObjectExpression'].includes(
    unwrap({ expression: value })?.type
  )

// Walks a Program and calls `onString({ node, text, role })` for every
// string the file holds as a style: `role` is 'class' for a class list and
// 'value' for the value of a style declaration. `onDeclaration({ key,
// node })` is called for every style declaration key. A style file is read
// whole; in a view only the class attributes, the style slots and the
// colour attributes are read.
const walkStyles = ({ kind, onDeclaration, onString, program }) => {
  const isView = kind === FILE_KIND.VIEW

  // The role a child inherits: a declaration's value is a 'value', a JSX
  // class attribute holds a 'class' list, a style slot holds declarations,
  // and in a style file every other string is a class list unless it names
  // variants.
  const roleOfChild = ({ ancestors, key, node, role }) => {
    if (node.type === 'Property' && key === 'value') {
      const name = keyName({ property: node }) ?? ''
      const inSlot = role === STYLE_SLOT
      if (
        inSlot ||
        (!isView && isStyleObject({ node: ancestors.at(-1) }))
      ) {
        onDeclaration({ key: name, node })
        return inSlot && isContainer({ value: node.value })
          ? STYLE_SLOT
          : 'value'
      }
      if (CLASS_KEYS.has(name)) return 'class'
      if (isView) {
        if (STYLE_NAME_RE.test(name)) return STYLE_SLOT
        return role === 'value' ? 'value' : null
      }
      return holdsVariantNames({ ancestors, property: node }) ? null : role
    }
    if (node.type === 'JSXAttribute' && key === 'value') {
      const name =
        node.name?.type === 'JSXIdentifier' ? node.name.name : ''
      if (CLASS_NAME_RE.test(name)) return 'class'
      if (STYLE_NAME_RE.test(name)) return STYLE_SLOT
      if (COLOR_ATTRIBUTE_RE.test(name)) return 'value'
      return null
    }
    if (
      isView &&
      node.type === 'VariableDeclarator' &&
      key === 'init' &&
      STYLE_NAME_RE.test(node.id?.name ?? '')
    ) {
      return STYLE_SLOT
    }
    return role
  }

  const visit = ({ ancestors, node, parentKey, role }) => {
    if (!node || typeof node.type !== 'string') return
    if (TYPE_NODES.has(node.type)) return
    const parent = ancestors.at(-1)
    if (node.type === 'Literal' && typeof node.value === 'string') {
      const isSource = SOURCE_PARENTS.has(parent?.type ?? '')
      const isKey = parent?.type === 'Property' && parentKey === 'key'
      const stringRole = role === STYLE_SLOT ? 'value' : role
      if (stringRole && !isSource && !isKey) {
        onString({ node, role: stringRole, text: node.value })
      }
      return
    }
    if (node.type === 'TemplateLiteral' && role) {
      const stringRole = role === STYLE_SLOT ? 'value' : role
      node.quasis.forEach((quasi) =>
        onString({
          node,
          role: stringRole,
          text: quasi.value.cooked ?? ''
        })
      )
    }
    const nextAncestors = [...ancestors, node]
    childEntries({ node }).forEach(([key, value]) =>
      (Array.isArray(value) ? value : [value]).forEach((child) =>
        visit({
          ancestors: nextAncestors,
          node: child,
          parentKey: key,
          role: roleOfChild({ ancestors, key, node, role })
        })
      )
    )
  }

  visit({
    ancestors: [],
    node: program,
    parentKey: null,
    role: isView ? null : 'class'
  })
}

// The style props a view cannot be judged by: a spread or a computed key in
// an inline style object hides what it sets.
const collectOpaqueStyleProps = ({ program }) => {
  const found = []
  const visit = ({ node }) => {
    if (!node || typeof node.type !== 'string') return
    if (
      node.type === 'JSXAttribute' &&
      node.name?.type === 'JSXIdentifier' &&
      /(^s|S)tyle$/.test(node.name.name) &&
      node.value?.type === 'JSXExpressionContainer'
    ) {
      const expression = unwrap({ expression: node.value.expression })
      const objects =
        expression?.type === 'ArrayExpression'
          ? expression.elements.map((expression) => unwrap({ expression }))
          : [expression]
      objects
        .filter((object) => object?.type === 'ObjectExpression')
        .flatMap((object) => object.properties)
        .filter(
          (property) =>
            property.type !== 'Property' ||
            property.computed ||
            keyName({ property }) === undefined
        )
        .forEach((property) =>
          found.push({ kind: 'styleNotLiteral', node: property })
        )
    }
    childEntries({ node })
      .flatMap(([, value]) => value)
      .forEach((child) => visit({ node: child }))
  }
  visit({ node: program })
  return found
}

// Every positioning problem of a file the positions-only check applies to:
// `classToken` for a styling class, `styleKey` for a visual declaration and
// `styleNotLiteral` for an inline style the check cannot read.
export const collectPositioningViolations = ({ kind, program }) => {
  const violations = []
  walkStyles({
    kind,
    onDeclaration: ({ key, node }) => {
      if (declarationKind({ key }) !== 'positioning') {
        violations.push({ key, kind: 'styleKey', node })
      }
    },
    onString: ({ node, role, text }) => {
      if (role !== 'class') return
      findStylingClassTokens({ value: text }).forEach((found) =>
        violations.push({ ...found, kind: 'classToken', node })
      )
    },
    program
  })
  if (kind === FILE_KIND.VIEW) {
    violations.push(...collectOpaqueStyleProps({ program }))
  }
  return violations
}

const stringValueOf = ({ node }) => {
  if (node.type === 'Literal') return typeof node.value === 'string' ? node.value : null
  return node.type === 'TemplateLiteral'
    ? node.quasis.map(({ value }) => value.cooked ?? '').join(' ')
    : null
}

// The JSX attribute whose value `node` is, directly or in its braces.
const attributeHolding = ({ node }) => {
  const holder = node.parent?.type === 'JSXExpressionContainer' ? node.parent : node
  return holder.parent?.type === 'JSXAttribute' ? holder.parent : null
}

// A string a fragment attribute holds directly, such as `href="#add"`.
const isFragment = ({ node }) =>
  FRAGMENT_ATTRIBUTES.has(attributeHolding({ node })?.name.name)

// The raw colours of a source file (harness/literals LIT-13): its every
// string, a template's text included, inside a JSX attribute or not; only the
// string a fragment attribute holds directly is left out.
const collectRawColours = ({ program }) =>
  nodesBelow({ node: program })
    .filter((node) => !isFragment({ node }))
    .map((node) => ({ node, value: stringValueOf({ node }) }))
    .filter(({ value }) => value !== null && isRawColor({ value }))
    .map(({ node, value }) => ({ kind: 'rawColor', node, value }))

// Every token-value problem of a style file or view: `rawColor`,
// `paletteColor` and `arbitraryValue`; of any other source file, `rawColor`.
export const collectTokenValueViolations = ({ kind, program }) => {
  if (kind === FILE_KIND.SOURCE) return collectRawColours({ program })
  const violations = []
  walkStyles({
    kind,
    onDeclaration: () => {},
    onString: ({ node, role, text }) => {
      if (role === 'value') {
        if (isRawColor({ value: text })) {
          violations.push({ kind: 'rawColor', node, value: text })
        }
        return
      }
      // A string that is one raw colour whole is judged whole, before it is
      // split into classes, so a colour with spaces keeps its value.
      if (isWholeRawColor({ value: text })) {
        violations.push({ kind: 'rawColor', node, value: text.trim() })
        return
      }
      findClassValueProblems({ value: text }).forEach((found) =>
        violations.push({ ...found, node })
      )
    },
    program
  })
  // LIT-13: a raw colour the file holds outside its styles is refused too,
  // once: a node its style walk reported is not reported again.
  const reported = new Set(violations.map(({ node }) => node))
  return [
    ...violations,
    ...collectRawColours({ program }).filter(
      ({ node }) => !reported.has(node)
    )
  ]
}
