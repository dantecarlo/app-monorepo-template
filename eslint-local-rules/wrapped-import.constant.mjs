export const PRIMITIVE_PACKAGE = 'react-native'

export const ROUTER_PACKAGE = 'expo-router'

export const WRAPPED_FINDING = Object.freeze({
  HOOK_OUTSIDE_ROUTING: 'hookOutsideRouting',
  PRIMITIVE_OUTSIDE_BLOCK: 'primitiveOutsideBlock',
  WHOLE_MODULE: 'wholeModule'
})

export const UI_FOLDER = 'src/components/ui'

export const ROUTING_FOLDER = 'src/lib/routing'

export const ROUTER_HOOK_RE = /^use[A-Z]/u

export const ROUTER_OBJECT = 'router'

export const APP_RE = /^(?<app>apps\/[^/]+)\//u

export const MISSING_DIRECTORY = 'ENOENT'

// The `vi` helpers that replace a module, and so its names.
export const VI_REPLACING_HELPERS = new Set(['doMock', 'mock'])

export const UNWRAPPED_TYPES = new Set([
  'TSAsExpression',
  'TSSatisfiesExpression',
  'TSTypeAssertion'
])

export const FACTORY_TYPES = new Set([
  'ArrowFunctionExpression',
  'FunctionExpression'
])

// The names a dynamic `import()` or a `require()` hands its code: the keys
// of an object pattern it is destructured into (`const { A } = await
// import('x')`), or the one property read off it (`require('x').A`); null
// for anything else, a rest element or a computed key included.
export const PASS_THROUGH_TYPES = new Set(['AwaitExpression', 'ChainExpression'])
