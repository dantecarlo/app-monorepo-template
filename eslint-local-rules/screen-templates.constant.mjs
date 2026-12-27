export const TEMPLATE_FINDING = Object.freeze({
  SCREEN_ELEMENT: 'screenElement',
  SCREEN_IMPORTS_COMPONENT: 'screenImportsComponent',
  SCREEN_WITHOUT_COMPONENT: 'screenWithoutComponent',
  SCREEN_WITHOUT_TEMPLATE: 'screenWithoutTemplate',
  TEMPLATE_IMPORT: 'templateImport'
})

// The folder of the templates layer, read from this repository's layer
// contract; a contract with no templates layer fails the load.
export const TEMPLATES_LAYER = 'templates'

export const MISSING_DIRECTORY = 'ENOENT'

export const APP_RE = /^(?<app>apps\/[^/]+)\/src\//u

export const SCREEN_RE =
  /^(?!.*\/__tests__\/)apps\/[^/]+\/src\/(?<folder>screens(?:\/.+)?)\/[^/]+\.screen\.tsx$/u

export const UI_SOURCE_RE = /^@\/components\/ui(?:\/|$)/u

export const COMPONENTS_SOURCE_RE = /^@\/components(?:\/|$)/u

// What a template may import besides ui blocks and its own files.
export const TEMPLATE_SOURCES = new Set([
  '@/helpers/layout.style',
  '@app/tokens',
  '@app/ui-contracts',
  'react'
])

export const LAYOUT_PACKAGE = 'react-native'

export const LAYOUT_NAMES = new Set(['Platform', 'StyleSheet', 'View'])

// What a screen may render besides template elements and its own
// components: React's own wrappers, imported from react.
export const REACT_PACKAGE = 'react'

export const REACT_ELEMENTS = new Set(['Fragment', 'Suspense'])

// The wrappers a component may be exported through.
export const COMPONENT_WRAPPERS = new Set(['forwardRef', 'memo'])
