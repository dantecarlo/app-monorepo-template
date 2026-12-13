// @ts-check
//
// Local ESLint plugin — turns three previously AI-judged code standards into
// deterministic lint rules. Imported directly by eslint.config.mjs (flat
// config accepts an inline plugin object, so no npm package install is needed).
//
// Rules:
//   no-inline-tailwind-classname  (#9)  — warn: ban string-literal className in
//                                          *.component.tsx / *.screen.tsx;
//                                          Tailwind classes belong in *.style.ts.
//   single-object-params          (#16) — warn: functions take ONE object param;
//                                          allow-lists event handlers, array
//                                          callbacks, reducers, and documented
//                                          third-party callbacks.
//   no-non-ascii-identifier       (#19) — warn: flag non-ASCII identifier names
//                                          (English-everywhere convention).
//
// #9 and #16 are intentionally `warn` (wired in eslint.rules.mjs): both have
// legitimate exceptions in the template's own example code that cannot be
// cleanly excluded by a static selector, and the project contract forbids ever
// leaving the validation gate red. #19 is `warn` by design (medium confidence).

import {
  isOriginKey,
  isPiiPropertyKey,
  isSnakeCaseKey,
  trackPropertyKeys
} from './analytics-property.detect.mjs'
import { innerHtmlValueOf, isConstantValue } from './inner-html.detect.mjs'
import { findJustifyingPhrase } from './justifying-comment.detect.mjs'
import { constantCase } from './constant-case.rule.mjs'
import { constantPlacement } from './constant-placement.rule.mjs'
import { noInlineDirective } from './no-inline-directive.rule.mjs'
import { noLet } from './no-let.rule.mjs'
import { noLoop } from './no-loop.rule.mjs'
import { testEachTitle } from './test-each-title.rule.mjs'
import { typePlacement } from './type-placement.rule.mjs'
import { SRC_ALIAS, toSrcAlias } from './package-src-alias.detect.mjs'
import { collectTopLevelViolations } from './suffix-contract.detect.mjs'
import { readFileSync } from 'node:fs'
import {
  collectPositioningViolations,
  collectTokenValueViolations,
  isAllowlisted,
  positionsOnlyScope,
  STYLE_ALLOWLIST_FILE,
  STYLE_RULE,
  tokenValuesScope
} from './style-positioning.detect.mjs'
import { isOutsideUiKit, isUiKitSource } from './ui-kit.detect.mjs'
import { fileURLToPath } from 'node:url'
import {
  collectSeamViolations,
  indexRegistry,
  isInScope,
  readSeamInputs,
  toRepoPath
} from './dependency-seam.detect.mjs'
import {
  branchesOnError,
  buildsError,
  collectSeamTypeVendorImports,
  DATA_ACCESS_FINDING,
  isAdapterOption,
  isEmptyIdFallback,
  isSeamTypePath,
  serviceAdapterSpecifiers
} from './data-access.detect.mjs'
import {
  collectDataStateViolations,
  createDeclarationReader,
  dataStateAppOf
} from './data-state.detect.mjs'
import {
  appSrcOf,
  importFinding,
  isJudgedSource,
  LAYER_FINDING,
  readArchitecture
} from './architecture.detect.mjs'
import {
  appOf,
  collectScreenViolations,
  collectTemplateViolations,
  createTemplatesReader,
  isScreenFile,
  templateOf
} from './screen-templates.detect.mjs'
import {
  collectWrappedViolations,
  createUiBlockReader
} from './wrapped-import.detect.mjs'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

// Names whose call site means "this callback's positional params are dictated
// by a third party / language contract", so single-object-params does not apply.
const ARRAY_CALLBACK_METHODS = new Set([
  'every',
  'filter',
  'find',
  'findIndex',
  'findLast',
  'findLastIndex',
  'flatMap',
  'forEach',
  'map',
  'reduce',
  'reduceRight',
  'some',
  'sort'
])

// Documented third-party callback hosts (code-standards Rule 5 exceptions:
// TanStack queryFn/onError, MSW handlers, RN Pressable style fn, etc.). When a
// function literal is passed as an argument to a call whose callee name (or
// member property) is in this set, its positional params are allowed.
const THIRD_PARTY_CALLBACK_NAMES = new Set([
  'addEventListener',
  'createServer',
  'forEach',
  'http',
  'https',
  'onError',
  'onSuccess',
  'queryFn',
  'removeEventListener',
  'setInterval',
  'setTimeout',
  'subscribe'
])

// Param names that signal an event-handler / callback contract.
const EVENT_PARAM_RE = /^(_?e|_?ev|_?evt|_?event|_?args?|_?next|_?prev)$/i

// The last code point of ASCII: a name with a character above it is not
// ASCII.
const ASCII_MAX_CODE_POINT = 0x7f

const hasNonAsciiCharacter = (name) =>
  [...name].some(
    (character) => (character.codePointAt(0) ?? 0) > ASCII_MAX_CODE_POINT
  )

const getCalleeName = (node) => {
  if (!node) return undefined
  if (node.type === 'Identifier') return node.name
  if (node.type === 'MemberExpression' && node.property) {
    return node.property.name
  }
  return undefined
}

// True when this function literal is an argument to a call we allow-list
// (array callback method OR documented third-party callback host).
const isAllowedCallbackArgument = (node) => {
  const parent = node.parent
  if (!parent || parent.type !== 'CallExpression') return false
  if (!parent.arguments.includes(node)) return false

  const callee = parent.callee
  // Array callback: foo.map(fn) / arr.reduce(fn)
  if (
    callee.type === 'MemberExpression' &&
    callee.property &&
    ARRAY_CALLBACK_METHODS.has(callee.property.name)
  ) {
    return true
  }

  const name = getCalleeName(callee)
  return name !== undefined && THIRD_PARTY_CALLBACK_NAMES.has(name)
}

// True when this is a function literal used directly as a JSX attribute value
// (e.g. onClick={(e, x) => ...}) — DOM/RN event-handler contract.
const isJsxAttributeCallback = (node) => {
  const parent = node.parent
  return (
    parent !== undefined &&
    parent.type === 'JSXExpressionContainer' &&
    parent.parent !== undefined &&
    parent.parent.type === 'JSXAttribute'
  )
}

// True when the FIRST param reads like an event/arg, signalling a handler
// whose signature is dictated by the caller, not by us.
const looksLikeEventHandler = (params) => {
  const first = params[0]
  return (
    first !== undefined &&
    first.type === 'Identifier' &&
    EVENT_PARAM_RE.test(first.name)
  )
}

// ---------------------------------------------------------------------------
// Rule: no-inline-tailwind-classname (#9)
// ---------------------------------------------------------------------------
const noInlineTailwindClassname = {
  meta: {
    docs: {
      description:
        'Disallow string-literal className values in components/screens — Tailwind classes belong in *.style.ts constants.'
    },
    messages: {
      inline:
        'No inline Tailwind className literal — extract the class string into a *.style.ts constant (code-standards: Tailwind-in-constants).'
    },
    schema: [],
    type: 'suggestion'
  },
  create(context) {
    const report = (node) => context.report({ messageId: 'inline', node })

    return {
      JSXAttribute(node) {
        if (!node.name || node.name.name !== 'className') return
        const value = node.value
        if (!value) return

        // className="literal string"
        if (value.type === 'Literal' && typeof value.value === 'string') {
          report(value)
          return
        }

        if (value.type !== 'JSXExpressionContainer') return
        const expr = value.expression

        // className={'literal'} or className={`static template`} (no
        // interpolation). Templates WITH interpolation usually compose
        // *.style constants, so they are left alone.
        if (expr.type === 'Literal' && typeof expr.value === 'string') {
          report(expr)
          return
        }
        if (
          expr.type === 'TemplateLiteral' &&
          expr.expressions.length === 0
        ) {
          report(expr)
        }
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Rule: single-object-params (#16)
// ---------------------------------------------------------------------------
const singleObjectParams = {
  meta: {
    docs: {
      description:
        'Functions take a single destructured object parameter — no positional argument lists (code-standards Rule 5).'
    },
    messages: {
      positional:
        'Use a single destructured object parameter instead of {{count}} positional params (code-standards Rule 5). Allowed exceptions: event handlers, array callbacks, reducers, documented third-party callbacks.'
    },
    schema: [],
    type: 'suggestion'
  },
  create(context) {
    const check = (node) => {
      const params = node.params
      if (params.length <= 1) return

      // Rest params (...args) are a single variadic contract — allow.
      if (params.some((p) => p.type === 'RestElement')) return

      // Allow-listed contexts where the signature is dictated externally.
      if (isJsxAttributeCallback(node)) return
      if (isAllowedCallbackArgument(node)) return
      if (looksLikeEventHandler(params)) return

      context.report({
        data: { count: String(params.length) },
        messageId: 'positional',
        node
      })
    }

    return {
      ArrowFunctionExpression: check,
      FunctionDeclaration: check,
      FunctionExpression: check
    }
  }
}

// ---------------------------------------------------------------------------
// Rule: no-non-ascii-identifier (#19)
// ---------------------------------------------------------------------------
const noNonAsciiIdentifier = {
  meta: {
    docs: {
      description:
        'Identifiers must use ASCII characters only (English-everywhere convention).'
    },
    messages: {
      nonAscii:
        'Identifier "{{name}}" contains non-ASCII characters — use English ASCII identifiers (code-standards: English everywhere).'
    },
    schema: [],
    type: 'suggestion'
  },
  create(context) {
    return {
      Identifier(node) {
        if (hasNonAsciiCharacter(node.name)) {
          context.report({
            data: { name: node.name },
            messageId: 'nonAscii',
            node
          })
        }
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Rule: logic-in-view + single-use-state (logic-in-hook enforcement)
// ---------------------------------------------------------------------------
//
// A use{Name}.hook.ts is REQUIRED when a *.component.tsx / *.screen.tsx holds
// LOGIC. no-restricted-syntax selectors already ban useEffect/useMemo/
// useCallback/useRef and inline fetch/async in views, but selectors CANNOT
// count occurrences or measure a function body's statement length. These two
// rules cover the parts that need counting / structural inspection:
//
//   logic-in-view      (ERROR) — 2+ useState in one view; an event handler
//                                 whose body branches / has 2+ statements /
//                                 awaits; a derivation const initialised by
//                                 .map/.filter/.sort/.reduce that is NOT inline
//                                 in JSX (assigned to a const, then used).
//   single-use-state   (WARN)  — exactly ONE useState. A single boolean toggle
//                                 (isOpen/isExpanded) is allowed inline, but a
//                                 single useState holding business/derived state
//                                 still belongs in a hook — and the two are not
//                                 statically distinguishable, so this is
//                                 guidance, not a hard gate.
//
// Both rules ONLY run on files the config scopes to them (the component/screen
// override globs); they do not self-filter by filename so the override stays
// the single source of scope truth (matching the other local rules).

const USE_STATE_NAME = 'useState'

// Array methods that PRODUCE a new shape when their result is captured. .find
// returns a single element (not a new collection) and is intentionally omitted:
// `const x = list.find(...)` is a lookup, not a view-model transform.
const DERIVATION_METHODS = new Set([
  'filter',
  'flatMap',
  'map',
  'reduce',
  'sort'
])

// Handler attribute names look like onPress / onClick / onChange (on + Cap).
const ON_HANDLER_ATTR_RE = /^on[A-Z]/
// Handler variable names look like handleSubmit / onSelect.
const HANDLER_VAR_RE = /^(handle|on)[A-Z]/

// True when a function body (arrow or block) contains control-flow branching,
// 2+ statements, or an await — i.e. it carries behaviour, not a single
// pass-through expression.
const handlerBodyHasLogic = (fn) => {
  const body = fn.body
  // Expression-bodied arrow: onPress={() => doThing()} — single expression,
  // allowed. An immediate await still counts as logic.
  if (body.type !== 'BlockStatement') {
    return body.type === 'AwaitExpression' || fn.async === true
  }
  const statements = body.body
  if (statements.length >= 2) return true
  if (fn.async === true) return true
  return statements.some(
    (stmt) =>
      stmt.type === 'IfStatement' ||
      stmt.type === 'SwitchStatement' ||
      stmt.type === 'TryStatement' ||
      stmt.type === 'ForStatement' ||
      stmt.type === 'ForOfStatement' ||
      stmt.type === 'WhileStatement' ||
      (stmt.type === 'ExpressionStatement' &&
        stmt.expression.type === 'AwaitExpression')
  )
}

// True when a function literal is the value of an on*-handler JSX attribute.
const isHandlerJsxAttribute = (fn) => {
  const container = fn.parent
  if (!container || container.type !== 'JSXExpressionContainer')
    return false
  const attr = container.parent
  return (
    attr !== undefined &&
    attr.type === 'JSXAttribute' &&
    attr.name !== undefined &&
    typeof attr.name.name === 'string' &&
    ON_HANDLER_ATTR_RE.test(attr.name.name)
  )
}

// True when a function literal is assigned to a `const handle*/on*` declarator.
const isHandlerVariable = (fn) => {
  const declarator = fn.parent
  return (
    declarator !== undefined &&
    declarator.type === 'VariableDeclarator' &&
    declarator.id !== undefined &&
    declarator.id.type === 'Identifier' &&
    HANDLER_VAR_RE.test(declarator.id.name)
  )
}

// True when a node is (transitively) the direct child of a JSXExpression
// container — i.e. it is rendered inline like {arr.map(...)} rather than
// captured into a const. Walks past wrapping member/call chains so
// {arr.filter(...).map(...)} is still recognised as inline.
const isInlineJsxExpression = (node) => {
  const parent = node.parent
  if (parent === undefined) return false
  if (parent.type === 'JSXExpressionContainer') return true
  return (
    (parent.type === 'CallExpression' ||
      parent.type === 'MemberExpression' ||
      parent.type === 'ChainExpression' ||
      parent.type === 'LogicalExpression' ||
      parent.type === 'ConditionalExpression') &&
    isInlineJsxExpression(parent)
  )
}

// Extract the trailing array-method name from a (possibly chained) call
// expression: arr.filter(...).map(...) → 'map'.
const derivationMethodOf = (node) => {
  if (node.type !== 'CallExpression') return undefined
  const callee = node.callee
  if (
    callee.type !== 'MemberExpression' ||
    callee.property === undefined
  ) {
    return undefined
  }
  const name = callee.property.name
  return DERIVATION_METHODS.has(name) ? name : undefined
}

const logicInView = {
  meta: {
    docs: {
      description:
        'Screens/components stay render-only — 2+ useState, branching handlers, and captured .map/.filter/.sort/.reduce derivations belong in a use{Name}.hook.ts (code-standards: logic-in-hook).'
    },
    messages: {
      derivation:
        'Move this {{method}}() derivation into a use{Name}.hook.ts — captured data transforms produce a new shape and are logic, not render (code-standards: logic-in-hook). Inline {arr.map(...)} in JSX is still allowed.',
      handler:
        'This handler branches / has multiple statements / awaits — extract it into a use{Name}.hook.ts and pass the result down (code-standards: logic-in-hook). Single pass-through handlers (onPress={() => onPress?.()}) stay inline.',
      multiState:
        'A screen/component with {{count}} useState calls holds state logic — move it into a use{Name}.hook.ts so the view stays render-only (code-standards: logic-in-hook).'
    },
    schema: [],
    type: 'suggestion'
  },
  create(context) {
    const useStateNodes = []

    return {
      'Program:exit'() {
        if (useStateNodes.length >= 2) {
          for (const node of useStateNodes) {
            context.report({
              data: { count: String(useStateNodes.length) },
              messageId: 'multiState',
              node
            })
          }
        }
      },
      CallExpression(node) {
        if (
          node.callee.type === 'Identifier' &&
          node.callee.name === USE_STATE_NAME
        ) {
          useStateNodes.push(node)
        }
      },
      'ArrowFunctionExpression, FunctionExpression'(node) {
        if (!isHandlerJsxAttribute(node) && !isHandlerVariable(node))
          return
        if (handlerBodyHasLogic(node)) {
          context.report({ messageId: 'handler', node })
        }
      },
      VariableDeclarator(node) {
        if (node.init === null || node.init === undefined) return
        const method = derivationMethodOf(node.init)
        if (method === undefined) return
        if (isInlineJsxExpression(node.init)) return
        context.report({
          data: { method },
          messageId: 'derivation',
          node: node.init
        })
      }
    }
  }
}

const singleUseState = {
  meta: {
    docs: {
      description:
        'A single useState in a screen/component may be a trivial toggle (allowed) or business state (belongs in a hook) — surfaced as guidance since the two are not statically distinguishable (code-standards: logic-in-hook).'
    },
    messages: {
      singleState:
        'This screen/component owns a useState. A single trivial boolean toggle (isOpen/isExpanded) is allowed inline, but business/derived state belongs in a use{Name}.hook.ts (code-standards: logic-in-hook).'
    },
    schema: [],
    type: 'suggestion'
  },
  create(context) {
    const useStateNodes = []

    return {
      'Program:exit'() {
        // Exactly one useState → guidance. 2+ is handled (as ERROR) by
        // logic-in-view; 0 is fine.
        if (useStateNodes.length !== 1) return
        context.report({
          messageId: 'singleState',
          node: useStateNodes[0]
        })
      },
      CallExpression(node) {
        if (
          node.callee.type === 'Identifier' &&
          node.callee.name === USE_STATE_NAME
        ) {
          useStateNodes.push(node)
        }
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Rule: core-import-boundary
// packages/core is the innermost layer: framework-agnostic and vendor-free by
// construction. Its production files import only their own modules, through
// the `#src/` key of core's package.json "imports" (a test pins that it maps
// into core's own src). A relative path is passed here and refused by
// package-src-alias instead. Any other `#` key is reported like a
// vendor. An `@/` alias resolves against the consuming app's src when
// core compiles from source, and `node:` builtins do not exist in React Native
// or the browser. Re-exports (`export ... from`) and `import()` with a literal
// specifier are judged like imports. Vendors enter through ports implemented
// OUTSIDE core.
// ---------------------------------------------------------------------------

const CORE_OWN_PREFIXES = [SRC_ALIAS, './', '../']

const literalSource = ({ node }) =>
  node.source?.type === 'Literal' && typeof node.source.value === 'string'
    ? node.source
    : null

const coreImportBoundary = {
  create(context) {
    const check = (node) => {
      const source = literalSource({ node })?.value
      if (typeof source !== 'string') return
      if (CORE_OWN_PREFIXES.some((prefix) => source.startsWith(prefix))) {
        return
      }
      context.report({
        data: { source },
        messageId: 'vendorInCore',
        node: node.source
      })
    }

    return {
      ExportAllDeclaration: check,
      ExportNamedDeclaration: check,
      ImportDeclaration: check,
      ImportExpression: check
    }
  },
  meta: {
    docs: {
      description:
        'packages/core imports nothing external — its own modules only, through `#src/` (clean-architecture dependency rule).'
    },
    messages: {
      vendorInCore:
        "'{{source}}' inside packages/core — the domain layer imports only its own modules, through `#src/` (no package, no `@/` alias, no other `#` key, no `node:` builtin). Implement the vendor behind a port OUTSIDE core."
    },
    schema: [],
    type: 'problem'
  }
}

// ---------------------------------------------------------------------------
// Rule: package-src-alias (code-standards §2)
// A package source reaches its own modules through the `#src/` key of its
// package.json, never by `./`, `../` or the `@/` alias, which resolves against
// the consuming app's src. Imports, re-exports and `import()` with a literal
// specifier are all judged. The fix writes the `#src/` form of the file the
// specifier resolves to, computed from the file's own path, and only when that
// alias resolves back to the same file through the package's whole "imports"
// map; a path that leaves the package's src, a missing file and a file no
// alias reaches are reported without one. Scoped to the packages' production
// files in eslint.config.mjs.
// ---------------------------------------------------------------------------

const packageSrcAlias = {
  create(context) {
    const filename = context.filename ?? context.getFilename()
    const check = (node) => {
      const literal = literalSource({ node })
      if (!literal) return
      const verdict = toSrcAlias({ filename, source: literal.value })
      if (!verdict) return
      const quote = literal.raw[0]
      context.report({
        data: { source: literal.value },
        messageId: 'useSrcAlias',
        node: literal,
        ...(verdict.alias && {
          fix: (fixer) =>
            fixer.replaceText(literal, `${quote}${verdict.alias}${quote}`)
        })
      })
    }

    return {
      ExportAllDeclaration: check,
      ExportNamedDeclaration: check,
      ImportDeclaration: check,
      ImportExpression: check
    }
  },
  meta: {
    docs: {
      description:
        'A package source imports its own modules through `#src/` (code-standards §2).'
    },
    fixable: 'code',
    messages: {
      useSrcAlias:
        "'{{source}}' in a package source — reach the package's own modules through `#src/` (its package.json \"imports\"), and another workspace by its `@app/*` name."
    },
    schema: [],
    type: 'problem'
  }
}

// ---------------------------------------------------------------------------
// Rule: no-justifying-comment (code-standards §1.2)
// A comment states what the code does. It is not a defense of the choice
// against alternatives, and never a log of how the change was made. Only the
// narrow phrase set in ./justifying-comment.detect.mjs fails the build; the
// broader grep tell in §1.2 stays a review aid.
// ---------------------------------------------------------------------------

const noJustifyingComment = {
  create(context) {
    const source = context.sourceCode ?? context.getSourceCode()

    return {
      Program() {
        for (const comment of source.getAllComments()) {
          const hit = findJustifyingPhrase(comment.value)
          if (!hit) continue
          context.report({
            data: { phrase: hit.label },
            loc: comment.loc,
            messageId: 'justifyingComment'
          })
        }
      }
    }
  },
  meta: {
    docs: {
      description:
        'Comments state what the code does, not why an alternative was rejected (code-standards §1.2).'
    },
    messages: {
      justifyingComment:
        'This comment argues for the code ("{{phrase}}") instead of stating what it does. Move the reasoning to the commit message or an ADR — code-standards §1.2.'
    },
    schema: [],
    type: 'suggestion'
  }
}

// ---------------------------------------------------------------------------
// Rule: suffix-contract (code-standards §3.1)
// A *.component.tsx / *.screen.tsx / *.hook.ts declares no top-level type and
// no top-level SCREAMING_SNAKE const. Those belong to the block's *.type.ts
// and *.constant.ts. Detection is shared with the test suite so the gate and
// its fixtures judge a file with the same code.
// ---------------------------------------------------------------------------

const suffixContract = {
  create(context) {
    return {
      Program(node) {
        for (const violation of collectTopLevelViolations(node.body)) {
          context.report({
            data: { name: violation.name ?? '' },
            messageId:
              violation.kind === 'type' ? 'typeInView' : 'constInView',
            node: violation.node
          })
        }
      }
    }
  },
  meta: {
    docs: {
      description:
        'A view or hook file declares no top-level types and no SCREAMING_SNAKE constants — they belong to the block siblings that own them by suffix (code-standards §3.1).'
    },
    messages: {
      constInView:
        "Top-level constant '{{name}}' in a view or hook — move it to the block's *.constant.ts (code-standards §3.1).",
      typeInView:
        "Top-level type declaration in a view or hook — move it to the block's *.type.ts (code-standards §3.1). There is no single-use exception: that is how a block's contract ends up buried in a .tsx with a dozen importers."
    },
    schema: [],
    type: 'problem'
  }
}

// ---------------------------------------------------------------------------
// Rule: pure-domain-adapter (code-standards Rule 6)
// A domain adapter under src/services/**/*.adapter.ts maps DTO -> domain shape
// and nothing else. The transport lives in the sibling *.service.ts, so the
// adapter is synchronous by construction: no async, no await, no fetch.
//
// Stated as purity, not as a vendor list, so it holds whichever backend a
// project selects at init. The transport adapters under src/lib/ are a
// different artifact and out of scope — this rule is wired to services only.
// ---------------------------------------------------------------------------

const pureDomainAdapter = {
  create(context) {
    const reportAsync = (node) => {
      if (!node.async) return
      context.report({ messageId: 'asyncAdapter', node })
    }

    return {
      ArrowFunctionExpression: reportAsync,
      AwaitExpression(node) {
        context.report({ messageId: 'awaitInAdapter', node })
      },
      CallExpression(node) {
        const { callee } = node
        const isFetch =
          (callee.type === 'Identifier' && callee.name === 'fetch') ||
          (callee.type === 'MemberExpression' &&
            callee.property &&
            callee.property.name === 'fetch')
        if (isFetch) context.report({ messageId: 'ioInAdapter', node })
      },
      FunctionDeclaration: reportAsync,
      FunctionExpression: reportAsync
    }
  },
  meta: {
    docs: {
      description:
        'A domain adapter is a pure DTO -> domain mapper: no async, no await, no fetch. Transport belongs in the sibling *.service.ts (code-standards Rule 6).'
    },
    messages: {
      asyncAdapter:
        'A domain adapter is synchronous — an `async` here means transport leaked in from the sibling *.service.ts (code-standards Rule 6).',
      awaitInAdapter:
        'No `await` in a domain adapter — it maps a DTO the service already resolved (code-standards Rule 6).',
      ioInAdapter:
        'No fetch() in a domain adapter — move the transport to the sibling *.service.ts (code-standards Rule 6).'
    },
    schema: [],
    type: 'problem'
  }
}

// ---------------------------------------------------------------------------
// Rules: style-positions-only and style-token-values (AGENTS.md § Styling
// lives in the components; code-standards §22)
// A screen, a route entry or a container only positions: its class strings,
// StyleSheet entries and style slots carry layout, spacing, size, position,
// overflow and visibility. The look lives in a component block
// (components/ui, or a screen's own components/), and every value, in every
// style file and view of both apps, comes from @app/tokens.
//
// Both rules scope themselves from the file's path through
// ./style-positioning.detect.mjs, which the freshness gate also reads. A
// file listed under a rule in eslint-style-positioning-allowlist.json is
// skipped by that rule; scripts/verify-allowlist-freshness.mjs fails an entry
// whose file no longer breaks it, so the list only shrinks.
// ---------------------------------------------------------------------------

const readStyleAllowlist = () => {
  try {
    const parsed = JSON.parse(
      readFileSync(
        new URL(`../${STYLE_ALLOWLIST_FILE}`, import.meta.url),
        'utf8'
      )
    )
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

const STYLE_ALLOWLIST = readStyleAllowlist()

const styleRule = ({ collect, meta, rule, scopeOf }) => ({
  create(context) {
    const scope = scopeOf(context.filename ?? context.getFilename())
    if (!scope) return {}
    if (
      isAllowlisted({ allowlist: STYLE_ALLOWLIST, path: scope.path, rule })
    ) {
      return {}
    }
    return {
      Program(program) {
        for (const { kind, node, ...data } of collect({
          kind: scope.kind,
          program
        })) {
          context.report({ data, messageId: kind, node })
        }
      }
    }
  },
  meta
})

const LOOK_HOME =
  "Render the component block that owns this look (components/ui, or a block in the screen's own components/), or add it there as a variant (AGENTS.md § Styling lives in the components)."

const stylePositionsOnly = styleRule({
  collect: collectPositioningViolations,
  meta: {
    docs: {
      description:
        'A screen, a route entry or a container only positions: its classes, StyleSheet entries and style slots carry layout, spacing, size, position, overflow and visibility. The look lives in a component block.'
    },
    messages: {
      classToken: `'{{token}}' is {{category}}, and a screen or section style only positions. ${LOOK_HOME}`,
      styleKey: `The style key '{{key}}' is not positioning, and a screen or section style only positions. ${LOOK_HOME}`,
      styleNotLiteral:
        'A screen or section style prop is an object literal with plain keys, so each key can be checked as positioning. Pass computed values as CSS custom properties, or move the styled element into a component block.'
    },
    schema: [],
    type: 'problem'
  },
  rule: STYLE_RULE.POSITIONS_ONLY,
  scopeOf: positionsOnlyScope
})

const styleTokenValues = styleRule({
  collect: collectTokenValueViolations,
  meta: {
    docs: {
      description:
        'Every style value comes from @app/tokens: no raw colour, no Tailwind palette colour, no arbitrary value.'
    },
    messages: {
      arbitraryValue:
        "'{{token}}' is an arbitrary value. Every style value comes from @app/tokens: use a token utility or a Tailwind scale step, and add a token to packages/tokens only when none fits.",
      paletteColor:
        "'{{token}}' is a Tailwind palette colour, not a design token. Use the colour token that carries this role (bg-scrim, bg-neutral-tint, border-divider).",
      rawColor:
        "'{{value}}' is a raw colour. Every colour comes from @app/tokens: a token utility on web (bg-accent), a token constant on mobile (colors.accent)."
    },
    schema: [],
    type: 'problem'
  },
  rule: STYLE_RULE.TOKEN_VALUES,
  scopeOf: tokenValuesScope
})

// ---------------------------------------------------------------------------
// Rule: ui-kit-boundary (AGENTS.md § Styling lives in the components)
// Only a block under components/ui imports a UI kit: a component library, its
// headless primitives or the class helpers it brings (./ui-kit.detect.mjs).
// Screens, sections and screen-local components import the ui blocks, so a
// kit is swapped by rewriting components/ui alone. Imports, re-exports and
// `import()` with a literal specifier are judged; the rule scopes itself from
// the file's path, like the two style rules.
// ---------------------------------------------------------------------------

const uiKitBoundary = {
  create(context) {
    if (!isOutsideUiKit(context.filename ?? context.getFilename()))
      return {}
    const check = (node) => {
      const source = literalSource({ node })?.value
      if (typeof source !== 'string' || !isUiKitSource(source)) return
      context.report({
        data: { source },
        messageId: 'kitOutsideUi',
        node: node.source
      })
    }

    return {
      ExportAllDeclaration: check,
      ExportNamedDeclaration: check,
      ImportDeclaration: check,
      ImportExpression: check
    }
  },
  meta: {
    docs: {
      description:
        'Only a components/ui block imports a UI kit, so the look and the kit live in one replaceable layer.'
    },
    messages: {
      kitOutsideUi:
        "'{{source}}' is a UI kit, and only a components/ui block may import one: the look and the kit live in one replaceable layer. Render the ui block that wraps it, or add that wrapper to components/ui (AGENTS.md § Styling lives in the components)."
    },
    schema: [],
    type: 'problem'
  }
}

// ---------------------------------------------------------------------------
// Rule: dependency-seam (code-standards §23)
// Every package is registered in .agents/contracts/dependencies.json and
// imported only inside its seam (./dependency-seam.detect.mjs); a package
// nobody registered fails, closed. The registry and the frozen allowlist are
// read once per lint run from the repository root this plugin lives in, and
// the file's path is taken relative to that root, so the verdict is the same
// whichever folder ESLint runs from.
// ---------------------------------------------------------------------------

const SEAM_ROOT = fileURLToPath(new URL('..', import.meta.url))
const SEAM_INPUTS = readSeamInputs({ root: SEAM_ROOT })
const SEAM_INDEX = indexRegistry({ registry: SEAM_INPUTS.registry })
const NO_SEAM = 'no file yet'

const dependencySeam = {
  create(context) {
    const path = toRepoPath({
      filename: context.filename ?? context.getFilename(),
      root: SEAM_ROOT
    })
    if (!path || !isInScope({ path })) return {}
    return {
      Program(program) {
        for (const { entry, kind, node, source } of collectSeamViolations({
          allowlist: SEAM_INPUTS.allowlist,
          index: SEAM_INDEX,
          path,
          program
        })) {
          const seam = Array.isArray(entry?.seam) ? entry.seam : []
          context.report({
            data: {
              category: entry?.category ?? '',
              name: entry?.name ?? '',
              seam: seam.length > 0 ? seam.join(', ') : NO_SEAM,
              source
            },
            messageId: kind,
            node
          })
        }
      }
    }
  },
  meta: {
    docs: {
      description:
        'Every package is registered in .agents/contracts/dependencies.json and imported only inside its seam; an unregistered package fails, closed.'
    },
    messages: {
      outsideSeam:
        "'{{source}}' is {{category}} ('{{name}}' in .agents/contracts/dependencies.json), and only its seam may import it: {{seam}}. Import the project module that wraps it (a @/lib/* adapter, a components/ui block, an @app/* package), or move this code into the seam (code-standards §23).",
      unregistered:
        "'{{source}}' is not in .agents/contracts/dependencies.json, so no file may import it. Register the package with its category and the seam that wraps it before any code uses it (code-standards §23)."
    },
    schema: [],
    type: 'problem'
  }
}

// ---------------------------------------------------------------------------
// Rule: wrapped-import (code-standards §22 and §23; decision 58)
// A name a project wrapper owns is imported only by that wrapper
// (./wrapped-import.detect.mjs): a react-native primitive a components/ui
// block is named after, only under that block's folder; an expo-router hook
// or its router object, only under the app's src/lib/routing/. The ui blocks
// are read from the workspace root the config passes (the repository by
// default), once per app per lint run; the file's path is taken relative to
// this plugin's repository, as local/dependency-seam takes it.
// ---------------------------------------------------------------------------

const UI_BLOCK_READERS = new Map()

const uiBlocksUnder = ({ root }) => {
  if (!UI_BLOCK_READERS.has(root)) {
    UI_BLOCK_READERS.set(root, createUiBlockReader({ root }))
  }
  return UI_BLOCK_READERS.get(root)
}

const wrappedImport = {
  create(context) {
    const path = toRepoPath({
      filename: context.filename ?? context.getFilename(),
      root: SEAM_ROOT
    })
    if (!path || !isInScope({ path })) return {}
    const [{ workspaceRoot = SEAM_ROOT } = {}] = context.options
    return {
      Program(program) {
        for (const {
          kind,
          name,
          node,
          owner,
          source
        } of collectWrappedViolations({
          blocksOf: uiBlocksUnder({ root: workspaceRoot }),
          path,
          program,
          testInfrastructure: SEAM_INDEX.testInfrastructure
        })) {
          context.report({
            data: { name, owner, source },
            messageId: kind,
            node
          })
        }
      }
    }
  },
  meta: {
    docs: {
      description:
        'A name a project wrapper owns is imported only by that wrapper: a react-native primitive a components/ui block is named after, an expo-router hook or its router object.'
    },
    messages: {
      hookOutsideRouting:
        "'{{name}}' of expo-router is navigation, and only {{owner}} may import it: call the app's own hook of @/lib/routing, and add it there under the app's own types when none fits (code-standards §23).",
      primitiveOutsideBlock:
        "'{{name}}' of react-native is wrapped by the {{owner}} block, and only that block's folder may import it: render @/components/ui/{{owner}} instead, and add a prop or a variant to it when this code needs one (code-standards §22).",
      wholeModule:
        "'{{source}}' is reached whole here, so the names a wrapper owns ({{owner}}) cannot be told apart from the rest: import the names this file uses by name (code-standards §23)."
    },
    schema: [
      {
        additionalProperties: false,
        properties: { workspaceRoot: { type: 'string' } },
        type: 'object'
      }
    ],
    type: 'problem'
  }
}

// ---------------------------------------------------------------------------
// Rule: no-analytics-pii-property
// A product event never carries personal data or a raw amount as a property
// (docs/analytics.md § Privacy). The keys come from PII_KEYS of scrubPII,
// read at load by analytics-property.detect.mjs; a key that ends in `amount`
// once normalised is refused beside them.
// ---------------------------------------------------------------------------

const noAnalyticsPiiProperty = {
  create(context) {
    return {
      CallExpression(node) {
        for (const { key, node: keyNode } of trackPropertyKeys({ node })) {
          if (!isPiiPropertyKey({ key })) continue
          context.report({
            data: { key },
            messageId: 'piiKey',
            node: keyNode
          })
        }
      }
    }
  },
  meta: {
    docs: {
      description:
        'Disallow a property key of a track call that is personal data (PII_KEYS of scrubPII) or a raw amount.'
    },
    messages: {
      piiKey:
        'Property "{{key}}" of a product event is personal data or a raw amount, and it would leave the device. Drop it, or send a bucket such as amount_range (docs/analytics.md § Privacy).'
    },
    schema: [],
    type: 'problem'
  }
}

// ---------------------------------------------------------------------------
// Rule: analytics-property-shape
// A property key of a product event is snake_case, and never one of the four
// origin keys each client registers once as a super property
// (docs/analytics.md § Naming and § Origin). A spread, a computed key and a
// properties object passed as a value are not read.
// ---------------------------------------------------------------------------

const analyticsPropertyShape = {
  create(context) {
    return {
      CallExpression(node) {
        for (const { key, node: keyNode } of trackPropertyKeys({ node })) {
          if (isOriginKey({ key })) {
            context.report({
              data: { key },
              messageId: 'originKey',
              node: keyNode
            })
          } else if (!isSnakeCaseKey({ key })) {
            context.report({
              data: { key },
              messageId: 'notSnakeCase',
              node: keyNode
            })
          }
        }
      }
    }
  },
  meta: {
    docs: {
      description:
        'Require snake_case property keys in a track call, and disallow setting an origin super property there.'
    },
    messages: {
      notSnakeCase:
        'Property "{{key}}" of a product event is not snake_case. Name it snake_case, a boolean with is_ or has_ (docs/analytics.md § Naming).',
      originKey:
        'Property "{{key}}" is an origin super property, which each client registers once at start; a call never sets it (docs/analytics.md § Origin).'
    },
    schema: [],
    type: 'problem'
  }
}

// ---------------------------------------------------------------------------
// Rule: no-dynamic-inner-html
// React writes the __html of dangerouslySetInnerHTML into the page as markup,
// unescaped, so its value is built only from literals and constants, never
// from a prop, state, a request or a call (./inner-html.detect.mjs). It
// judges a JSX attribute and a key of an object literal, the props of
// createElement among them, and holds no exception list.
// ---------------------------------------------------------------------------

const noDynamicInnerHtml = {
  create(context) {
    const sourceCode = context.sourceCode ?? context.getSourceCode()
    const judge = (node) => {
      const found = innerHtmlValueOf({ node })
      if (!found) return
      const constant =
        found.value !== null &&
        isConstantValue({ node: found.value, sourceCode })
      if (!constant) context.report({ messageId: 'dynamicInnerHtml', node })
    }
    return { JSXAttribute: judge, Property: judge }
  },
  meta: {
    docs: {
      description:
        'Require the value of dangerouslySetInnerHTML to be built only from literals and constants.'
    },
    messages: {
      dynamicInnerHtml:
        'dangerouslySetInnerHTML writes its __html into the page as markup, unescaped: build it only from literals and constants (an ALL_CAPS constant, an enum member, a const of those), never from a prop, state, a request or a call. Render dynamic text as children instead (docs/code-standards.md § 21).'
    },
    schema: [],
    type: 'problem'
  }
}

// ---------------------------------------------------------------------------
// Rules: screen-imports-templates and template-imports-ui (decision 0004)
// A screen renders a template and reaches no ui block; a template reaches
// nothing but ui blocks, its own files and the layout it positions with
// (./screen-templates.detect.mjs). Each judges an app only once it has a
// src/templates/ folder, the templates layer's, read from the workspace root
// the config passes (the repository by default), once per app per lint run.
// ---------------------------------------------------------------------------

const TEMPLATES_READERS = new Map()

const templatesUnder = ({ root }) => {
  if (!TEMPLATES_READERS.has(root)) {
    TEMPLATES_READERS.set(root, createTemplatesReader({ root }))
  }
  return TEMPLATES_READERS.get(root)
}

const WORKSPACE_ROOT_SCHEMA = [
  {
    additionalProperties: false,
    properties: { workspaceRoot: { type: 'string' } },
    type: 'object'
  }
]

// The repository path of the linted file, once its app has templates.
const templatedPathOf = (context) => {
  const path = toRepoPath({
    filename: context.filename ?? context.getFilename(),
    root: SEAM_ROOT
  })
  const app = path ? appOf({ path }) : null
  if (!app) return null
  const [{ workspaceRoot = SEAM_ROOT } = {}] = context.options
  return templatesUnder({ root: workspaceRoot })(app) ? path : null
}

const screenImportsTemplates = {
  create(context) {
    const path = templatedPathOf(context)
    if (!path || !isScreenFile({ path })) return {}
    return {
      Program(program) {
        for (const { kind, node, source } of collectScreenViolations({
          path,
          program
        })) {
          context.report({ data: { source }, messageId: kind, node })
        }
      }
    }
  },
  meta: {
    docs: {
      description:
        'A screen exports a component that renders a template of templates/, its own components, Suspense and fragments, and imports nothing from components/.'
    },
    messages: {
      screenElement:
        "A screen renders only a template's elements, its own components/, Suspense and fragments, never '{{source}}': move it into a component of the screen, or into the template (docs/architecture/screen-templates.md).",
      screenImportsComponent:
        "A screen imports nothing from @/components, where no template lives, never '{{source}}': render the template that composes it, or add the block to a template (docs/architecture/screen-templates.md).",
      screenWithoutComponent:
        'A screen file exports its component: a function, memo or forwardRef of one, through its declaration, export { X } or export default X.',
      screenWithoutTemplate:
        'A screen renders a template of @/templates at its root: walk the decision tree of docs/architecture/screen-templates.md to pick one.'
    },
    schema: WORKSPACE_ROOT_SCHEMA,
    type: 'problem'
  }
}

const templateImportsUi = {
  create(context) {
    const path = templatedPathOf(context)
    const template = path ? templateOf({ path }) : null
    if (!template) return {}
    return {
      Program(program) {
        for (const { kind, node, source } of collectTemplateViolations({
          program,
          template
        })) {
          context.report({ data: { source }, messageId: kind, node })
        }
      }
    }
  },
  meta: {
    docs: {
      description:
        'Every file of a template, its hooks and models included, imports only ui blocks, its own files, react, its contract, View, StyleSheet and Platform, the layout constants, the tokens and types.'
    },
    messages: {
      templateImport:
        "A template reads nothing but its props: '{{source}}' is not a ui block, its own file, its contract or View, StyleSheet or Platform. Pass what it needs as a prop from the screen, or wrap the host primitive in a ui block (docs/architecture/screen-templates.md)."
    },
    schema: WORKSPACE_ROOT_SCHEMA,
    type: 'problem'
  }
}

// ---------------------------------------------------------------------------
// Rule: data-state-contract (decision 0004, code-standards §17)
// Loading, empty and error travel as one DataStateType, and a component that
// takes one hands it to AsyncBoundary or to the block that renders it there
// (./data-state.detect.mjs). The declarations a props type resolves to are
// read from the workspace root the config passes (the repository by
// default), once per app per lint run.
// ---------------------------------------------------------------------------

const DECLARATION_READERS = new Map()

const declarationsUnder = ({ root }) => {
  if (!DECLARATION_READERS.has(root)) {
    DECLARATION_READERS.set(root, createDeclarationReader({ root }))
  }
  return DECLARATION_READERS.get(root)
}

const dataStateContract = {
  create(context) {
    const path = toRepoPath({
      filename: context.filename ?? context.getFilename(),
      root: SEAM_ROOT
    })
    const app = path ? dataStateAppOf({ path }) : null
    if (!app) return {}
    const [{ workspaceRoot = SEAM_ROOT } = {}] = context.options
    return {
      Program(program) {
        const index = declarationsUnder({ root: workspaceRoot })(app)
        for (const { kind, name, node } of collectDataStateViolations({
          index,
          path,
          program
        })) {
          context.report({ data: { name }, messageId: kind, node })
        }
      }
    }
  },
  meta: {
    docs: {
      description:
        'Loading, empty and error travel as one DataStateType, and a component hands the state it takes to AsyncBoundary or to the block that renders it there.'
    },
    messages: {
      dataStateDropped:
        "The data state '{{name}}' is never drawn: render it with AsyncBoundary, or hand it to the block that does (code-standards §17).",
      dataStateFlags:
        "'{{name}}' travel as one data state: declare a DataStateType of @app/ui-contracts, built by toDataState, and render it with AsyncBoundary (code-standards §17)."
    },
    schema: WORKSPACE_ROOT_SCHEMA,
    type: 'problem'
  }
}

// ---------------------------------------------------------------------------
// Rule: service-calls-runner (code-standards §6)
// A *.service.ts names its source and its error in one runQuery or runCall
// call of @app/core (./data-access.detect.mjs): it holds no throw, no try,
// no error it builds itself and no branch on an answer's error, so every
// failure reaches the screen as the AppError its domain named. Wired to
// every *.service.ts of the apps by eslint.rules.mjs.
// ---------------------------------------------------------------------------

const serviceCallsRunner = {
  create(context) {
    const report = (messageId) => (node) =>
      context.report({ messageId, node })
    const reportBuiltError = (node) => {
      if (buildsError({ node }))
        report(DATA_ACCESS_FINDING.ERROR_IN_SERVICE)(node)
    }
    const reportErrorBranch = (node) => {
      if (branchesOnError({ node })) {
        report(DATA_ACCESS_FINDING.BRANCH_ON_ERROR)(node)
      }
    }
    return {
      CallExpression: reportBuiltError,
      ConditionalExpression: reportErrorBranch,
      IfStatement: reportErrorBranch,
      NewExpression: reportBuiltError,
      ThrowStatement: report(DATA_ACCESS_FINDING.THROW_IN_SERVICE),
      TryStatement: report(DATA_ACCESS_FINDING.TRY_IN_SERVICE)
    }
  },
  meta: {
    docs: {
      description:
        'A service is one runQuery or runCall call that names its error: it throws, catches, builds an error and branches on one nowhere (code-standards §6).'
    },
    messages: {
      branchOnError:
        "A service does not branch on an answer's error: hand the answer to runQuery with the error descriptor or classifier of its domain, and the runner throws the AppError (code-standards §6).",
      errorInService:
        'A service builds no error: name its AppError (a { code, messageKey } descriptor or a classifier) to runQuery, or let runCall make one with buildServiceError (code-standards §6).',
      throwInService:
        'A service throws nothing itself: runQuery and runCall throw the AppError its domain names (code-standards §6).',
      tryInService:
        'A service catches nothing: runCall turns a rejection into the AppError buildServiceError makes of it (code-standards §6).'
    },
    schema: [],
    type: 'problem'
  }
}

// ---------------------------------------------------------------------------
// Rule: adapter-only-in-wrapper (code-standards §19)
// In a hook or a view, an adapter a services module exports is only ever the
// value of an `adapter` option of a lib/query wrapper
// (./data-access.detect.mjs): the wrapper calls it as adapter({ dto }), once
// per result, so no hook adapts by hand. A server read cached outside any
// wrapper is a service, which this rule does not read.
// ---------------------------------------------------------------------------

const adapterOnlyInWrapper = {
  create(context) {
    const sourceCode = context.sourceCode ?? context.getSourceCode()
    return {
      ImportDeclaration(node) {
        serviceAdapterSpecifiers({ node })
          .flatMap((specifier) =>
            sourceCode.getDeclaredVariables(specifier)
          )
          .flatMap(({ references }) => references)
          .filter(({ identifier }) => !isAdapterOption({ identifier }))
          .forEach(({ identifier }) =>
            context.report({
              data: { name: identifier.name },
              messageId: DATA_ACCESS_FINDING.ADAPTER_BY_HAND,
              node: identifier
            })
          )
      }
    }
  },
  meta: {
    docs: {
      description:
        "In a hook or a view, a service adapter is only the value of a lib/query wrapper's adapter option (code-standards §19)."
    },
    messages: {
      adapterByHand:
        "'{{name}}' is a service adapter: hand it to useAppQuery or useAppMutation as `adapter: {{name}}`, which call it with { dto }, instead of calling or passing it here (code-standards §19)."
    },
    schema: [],
    type: 'problem'
  }
}

// ---------------------------------------------------------------------------
// Rule: no-empty-id-fallback (code-standards §19)
// An id that is not known yet stays undefined, and the query that needs it
// is passed as `query: undefined`, which never runs: an empty string in its
// place (`rowId ?? ''`, `row.owner_id || ''`) would run the query against an
// id no row has (./data-access.detect.mjs).
// ---------------------------------------------------------------------------

const noEmptyIdFallback = {
  create(context) {
    return {
      LogicalExpression(node) {
        if (!isEmptyIdFallback({ node })) return
        context.report({
          messageId: DATA_ACCESS_FINDING.EMPTY_ID_FALLBACK,
          node
        })
      }
    }
  },
  meta: {
    docs: {
      description:
        'An id not known yet stays undefined: no empty string stands in for it (code-standards §19).'
    },
    messages: {
      emptyIdFallback:
        'An empty string stands in for an id here. Keep the id undefined and pass the query that needs it as `query: undefined` until it is known (code-standards §19).'
    },
    schema: [],
    type: 'problem'
  }
}

// ---------------------------------------------------------------------------
// Rule: seam-type-vendor-free (code-standards §14)
// A lib seam's public .type.ts, a non-test `apps/*/src/lib/**/*.type.ts`,
// imports no package outside the `core` category of the dependency registry
// (./data-access.detect.mjs): the vendor a seam wraps stays behind its hook,
// helper and adapter files, so a caller never learns the vendor's shapes.
// The file's path is taken relative to this plugin's repository, as
// local/dependency-seam takes it. It has no allowlist.
// ---------------------------------------------------------------------------

const seamTypeVendorFree = {
  create(context) {
    const path = toRepoPath({
      filename: context.filename ?? context.getFilename(),
      root: SEAM_ROOT
    })
    if (!path || !isSeamTypePath({ path })) return {}
    return {
      Program(program) {
        collectSeamTypeVendorImports({
          index: SEAM_INDEX,
          program
        }).forEach(({ category, node, source }) =>
          context.report({
            data: { category, source },
            messageId: DATA_ACCESS_FINDING.VENDOR_IN_SEAM_TYPE,
            node
          })
        )
      }
    }
  },
  meta: {
    docs: {
      description:
        "A lib seam's public .type.ts imports nothing from outside the core packages: the vendor it wraps stays behind the seam (code-standards §14)."
    },
    messages: {
      vendorInSeamType:
        "'{{source}}' is {{category}} in .agents/contracts/dependencies.json, and a lib seam's public type names only the seam's own types. Declare the shape the seam hands its callers here and map the vendor's type to it in the seam's hook, helper or adapter (code-standards §14)."
    },
    schema: [],
    type: 'problem'
  }
}

// ---------------------------------------------------------------------------
// Rule: layer-imports (harness/architecture ARCH-04 and ARCH-05; ADR 0007)
// Every `@/` specifier of a source file under an app's src/ reaches only the
// layers its layer's row of the layer contract lists, and its own layer only
// as far as the row's own scope allows (./architecture.detect.mjs). The
// contract is read from the workspace root the config passes (the repository
// by default), once per lint run; a file under __tests__/ is not judged.
// ---------------------------------------------------------------------------

const ARCHITECTURE_READS = new Map()

const architectureAt = ({ root }) => {
  if (!ARCHITECTURE_READS.has(root)) {
    ARCHITECTURE_READS.set(root, readArchitecture({ root }))
  }
  return ARCHITECTURE_READS.get(root)
}

const layerImports = {
  create(context) {
    const path = toRepoPath({
      filename: context.filename ?? context.getFilename(),
      root: SEAM_ROOT
    })
    const placed = path ? appSrcOf({ path }) : null
    if (!placed || !isJudgedSource({ srcPath: placed.srcPath })) return {}
    const [{ workspaceRoot = SEAM_ROOT } = {}] = context.options
    const contract = architectureAt({ root: workspaceRoot })
    const judge = (source) => {
      if (source?.type !== 'Literal' || typeof source.value !== 'string') {
        return
      }
      const finding = importFinding({
        contract,
        specifier: source.value,
        srcPath: placed.srcPath
      })
      if (!finding) return
      context.report({
        data: { from: finding.from, source: source.value, to: finding.to },
        messageId: finding.kind,
        node: source
      })
    }
    return {
      ExportAllDeclaration: (node) => judge(node.source),
      ExportNamedDeclaration: (node) => judge(node.source),
      ImportDeclaration: (node) => judge(node.source),
      ImportExpression: (node) => judge(node.source),
      TSImportType: (node) =>
        judge(node.argument?.literal ?? node.argument)
    }
  },
  meta: {
    docs: {
      description:
        'A source file of an app imports through @/ only the layers its row of .agents/contracts/architecture.json lists, and its own layer only as far as the row allows.'
    },
    messages: {
      [LAYER_FINDING.LAYER]:
        "'{{source}}' is the {{to}} layer, which the {{from}} layer may not import (.agents/contracts/architecture.json): move the code to a layer its row lists, or hand it in as a prop or an argument from a layer that may import it.",
      [LAYER_FINDING.OWN]:
        "'{{source}}' reaches another block of the {{from}} layer, which its row of .agents/contracts/architecture.json does not allow: move what both use to a shared layer, or combine them one layer up.",
      [LAYER_FINDING.UNKNOWN]:
        "'{{source}}' reaches a folder no layer of .agents/contracts/architecture.json names: move the code into the layer it belongs to."
    },
    schema: WORKSPACE_ROOT_SCHEMA,
    type: 'problem'
  }
}

const plugin = {
  meta: { name: 'local', version: '1.0.0' },
  rules: {
    'adapter-only-in-wrapper': adapterOnlyInWrapper,
    'analytics-property-shape': analyticsPropertyShape,
    'constant-case': constantCase,
    'constant-placement': constantPlacement,
    'core-import-boundary': coreImportBoundary,
    'data-state-contract': dataStateContract,
    'dependency-seam': dependencySeam,
    'layer-imports': layerImports,
    'pure-domain-adapter': pureDomainAdapter,
    'screen-imports-templates': screenImportsTemplates,
    'seam-type-vendor-free': seamTypeVendorFree,
    'service-calls-runner': serviceCallsRunner,
    'logic-in-view': logicInView,
    'no-analytics-pii-property': noAnalyticsPiiProperty,
    'no-dynamic-inner-html': noDynamicInnerHtml,
    'no-inline-tailwind-classname': noInlineTailwindClassname,
    'no-empty-id-fallback': noEmptyIdFallback,
    'no-inline-directive': noInlineDirective,
    'no-let': noLet,
    'no-loop': noLoop,
    'no-justifying-comment': noJustifyingComment,
    'no-non-ascii-identifier': noNonAsciiIdentifier,
    'package-src-alias': packageSrcAlias,
    'single-object-params': singleObjectParams,
    'single-use-state': singleUseState,
    'style-positions-only': stylePositionsOnly,
    'style-token-values': styleTokenValues,
    'suffix-contract': suffixContract,
    'template-imports-ui': templateImportsUi,
    'test-each-title': testEachTitle,
    'type-placement': typePlacement,
    'ui-kit-boundary': uiKitBoundary,
    'wrapped-import': wrappedImport
  }
}

export default plugin
