// Display, position, stacking and visibility utilities that carry no value.
export const POSITIONING_EXACT = new Set([
  'absolute',
  'block',
  'box-border',
  'box-content',
  'collapse',
  'container',
  // align-content only: `content-['…']` and `content-none` set generated
  // text, so the family is not a prefix.
  'content-around',
  'content-baseline',
  'content-between',
  'content-center',
  'content-end',
  'content-evenly',
  'content-normal',
  'content-start',
  'content-stretch',
  'contents',
  'fixed',
  'flex',
  'flow-root',
  'grid',
  'grow',
  'group',
  'hidden',
  'inline',
  'inline-block',
  'inline-flex',
  'inline-grid',
  'invisible',
  'isolate',
  'isolation-auto',
  'list-item',
  'not-sr-only',
  'peer',
  'relative',
  'shrink',
  'sr-only',
  'static',
  'sticky',
  'table',
  'table-cell',
  'table-row',
  'text-center',
  'text-end',
  'text-justify',
  'text-left',
  'text-nowrap',
  'text-right',
  'text-start',
  'text-wrap',
  'truncate',
  'visible'
])

// Families whose every value is layout: `${prefix}-<value>`.
export const POSITIONING_PREFIXES = [
  'align',
  'aspect',
  'auto-cols',
  'auto-rows',
  'basis',
  'bottom',
  'break',
  'clear',
  'col',
  'columns',
  'contain',
  'end',
  'flex',
  'float',
  'gap',
  'grid-cols',
  'grid-flow',
  'grid-rows',
  'grow',
  'h',
  'inset',
  'items',
  'justify',
  'left',
  'line-clamp',
  'm',
  'max-h',
  'max-w',
  'mb',
  'me',
  'min-h',
  'min-w',
  'ml',
  'mr',
  'ms',
  'mt',
  'mx',
  'my',
  'object',
  'order',
  'overflow',
  'overscroll',
  'p',
  'pb',
  'pe',
  'pl',
  'place',
  'pointer-events',
  'pr',
  'ps',
  'pt',
  'px',
  'py',
  'right',
  'row',
  'scroll-m',
  'scroll-mb',
  'scroll-ml',
  'scroll-mr',
  'scroll-mt',
  'scroll-mx',
  'scroll-my',
  'scroll-p',
  'scroll-pb',
  'scroll-pl',
  'scroll-pr',
  'scroll-pt',
  'scroll-px',
  'scroll-py',
  'self',
  'shrink',
  'size',
  'snap',
  'space-x',
  'space-y',
  'start',
  'top',
  'touch',
  'translate',
  'translate-x',
  'translate-y',
  'w',
  'whitespace',
  'z'
]

// Positioning CSS properties, in their kebab-case spelling. An arbitrary
// property (`[grid-template-columns:…]`), an inline style key and a React
// Native StyleSheet key (camelCase) all resolve against this set.
export const POSITIONING_PROPERTIES = new Set([
  'align-content',
  'align-items',
  'align-self',
  'aspect-ratio',
  'block-size',
  'bottom',
  'box-sizing',
  'column-gap',
  'contain',
  'direction',
  'display',
  'end',
  'flex',
  'flex-basis',
  'flex-direction',
  'flex-flow',
  'flex-grow',
  'flex-shrink',
  'flex-wrap',
  'gap',
  'grid',
  'grid-area',
  'grid-auto-columns',
  'grid-auto-flow',
  'grid-auto-rows',
  'grid-column',
  'grid-column-end',
  'grid-column-start',
  'grid-row',
  'grid-row-end',
  'grid-row-start',
  'grid-template',
  'grid-template-areas',
  'grid-template-columns',
  'grid-template-rows',
  'height',
  'inline-size',
  'isolation',
  'justify-content',
  'justify-items',
  'justify-self',
  'left',
  'max-block-size',
  'max-height',
  'max-inline-size',
  'max-width',
  'min-block-size',
  'min-height',
  'min-inline-size',
  'min-width',
  'object-fit',
  'object-position',
  'order',
  'overflow',
  'overflow-wrap',
  'overflow-x',
  'overflow-y',
  'place-content',
  'place-items',
  'place-self',
  'pointer-events',
  'position',
  'right',
  'row-gap',
  'start',
  'text-align',
  'text-align-vertical',
  'top',
  'touch-action',
  'translate',
  'vertical-align',
  'visibility',
  'white-space',
  'width',
  'word-break',
  'z-index'
])

// Property families every member of which positions. React Native spells
// some members its own way (`paddingHorizontal`, `marginVertical`).
export const POSITIONING_PROPERTY_PREFIXES = [
  'inset',
  'margin',
  'overscroll-behavior',
  'padding',
  'scroll-margin',
  'scroll-padding'
]

// A style key that is not positioning but still a style declaration: the
// visual families of CSS and React Native. A key matching neither list is not
// a declaration (a StyleSheet entry name, a constant name), so its string
// value is read as a class list.
export const VISUAL_PROPERTY_RE =
  /^(accent|animation|backdrop|backface|background|border|box|caret|color|cursor|elevation|fill|filter|font|include|letter|line|mix|opacity|outline|overlay|resize|shadow|stroke|text|tint|transform|transition|user)/

// Where a non-positioning token belongs, for the report. Checked in order:
// a font-size token must be read as typography before `text-` reads as color.
export const CATEGORIES = [
  [
    'typography',
    /^(font-|text-(amount|amount-hero|body|button|caption|display|heading|label|title|xs|sm|base|lg|[2-9]?xl|balance|pretty|ellipsis|clip|\[length)|leading-|tracking-|italic$|not-italic$|uppercase$|lowercase$|capitalize$|normal-case$|antialiased$|subpixel-antialiased$|(tabular|oldstyle|lining|proportional)-nums$|ordinal$|slashed-zero$|(diagonal|stacked)-fractions$|underline|overline$|line-through$|no-underline$|decoration-|list-|indent-|hyphens-)/
  ],
  ['border', /^(border|rounded|ring|inset-ring|outline|divide)/],
  [
    'effect',
    /^(shadow|inset-shadow|opacity|blur|backdrop-|mix-blend|bg-blend|drop-shadow|brightness|contrast|saturate|grayscale|invert|sepia|hue-rotate|filter|mask-|glass-card|aurora)/
  ],
  [
    'motion',
    /^(transition|duration|ease|animate|delay|scale|rotate|skew|transform|will-change|origin|perspective|backface)/
  ],
  [
    'color',
    /^(text-|bg-|fill-|stroke-|from-|via-|to-|accent-|caret-|placeholder|scheme-)/
  ],
  ['interaction', /^(cursor|select|resize|appearance)/]
]

// The default Tailwind palette: a colour utility naming one of these does
// not come from @app/tokens, which define every colour the apps paint.
export const PALETTE_COLOR_RE =
  /^(bg|text|border(-[trblxyse])?|ring|ring-offset|outline|fill|stroke|from|via|to|decoration|divide|shadow|accent|caret|placeholder)-(white|black|(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3})(\/.+)?$/

// A raw colour: a hex literal, or a colour function with literal arguments.
export const RAW_HEX_RE = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i

export const COLOR_FUNCTION_RE = /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(/i

// A string that is one colour function whole, its spaces inside included.
export const WHOLE_COLOR_FUNCTION_RE = /^(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\([^()]*\)$/i

// JSX attributes that carry a colour value rather than a class list.
export const COLOR_ATTRIBUTE_RE = /(^colors?$|Color$|^fill$|^stroke$)/

export const APP_SOURCE_RE = /(?:^|\/)(apps\/[^/]+\/src\/.+)$/

// The source of an app or a package (harness/literals LIT-13).
export const WORKSPACE_SOURCE_RE = /(?:^|\/)((?:apps|packages)\/[^/]+\/src\/.+)$/u

export const TEST_PATH_RE =
  /(?:^|\/)(?:__tests__|__mocks__)\/|\.(?:test|spec)\.[cm]?[jt]sx?$|^apps\/[^/]+\/src\/test\//

export const COMPONENT_BLOCK_RE =
  /^apps\/[^/]+\/src\/(?:components\/ui\/|screens\/[^/]+\/components\/)/

export const FILE_KIND = Object.freeze({
  SOURCE: 'source',
  STYLE: 'style',
  VIEW: 'view'
})

// The exemption list both rules read, at the repository root. An entry is
// `{ path, rule, reason }`: it exempts one file from one rule, and says why
// the value cannot move. scripts/verify-allowlist-freshness.mjs fails an
// entry whose file no longer breaks its rule, so the list only shrinks.
export const STYLE_ALLOWLIST_FILE =
  'eslint-style-positioning-allowlist.json'

export const STYLE_RULE = Object.freeze({
  POSITIONS_ONLY: 'style-positions-only',
  TOKEN_VALUES: 'style-token-values'
})

// Variants are separated by `:` outside brackets and parentheses, so the
// `:` inside `[animation-delay:-2s]` or `data-[state=open]:` is not one.
export const OPENERS = new Set(['(', '['])

export const CLOSERS = new Set([')', ']'])

// Children that hold types, never runtime values.
export const TYPE_KEYS = new Set([
  'returnType',
  'typeAnnotation',
  'typeParameters'
])

export const TYPE_NODES = new Set([
  'TSDeclareFunction',
  'TSEnumDeclaration',
  'TSInterfaceDeclaration',
  'TSModuleDeclaration',
  'TSTypeAliasDeclaration'
])

export const SOURCE_PARENTS = new Set([
  'ExportAllDeclaration',
  'ExportNamedDeclaration',
  'ImportDeclaration',
  'ImportExpression'
])

// In a tailwind-variants config these hold variant NAMES, not classes.
export const VARIANT_NAME_KEYS = new Set(['defaultVariants'])

export const CLASS_KEYS = new Set(['class', 'className'])

// The attributes whose string, held directly, is a fragment and never a
// colour, though it may spell like one (`href="#add"`) (harness/literals
// LIT-13).
export const FRAGMENT_ATTRIBUTES = new Set(['href'])

export const TYPE_WRAPPERS = new Set(['TSAsExpression', 'TSSatisfiesExpression'])

// A name that holds a style in a view: the `style` prop, a React Native
// `contentContainerStyle`, a `contentStyle` option or a `*Style` constant.
export const STYLE_NAME_RE = /(?:^s|S)tyle$/

export const CLASS_NAME_RE = /(?:^c|C)lassName$/

export const STYLE_SLOT = 'styleSlot'
