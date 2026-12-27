// ---------------------------------------------------------------------------
// What the literal classifier (./literal.detect.mjs; harness/literals LIT-01
// to LIT-18) reads: the kinds of a refused literal, the syntax and the
// platform vocabularies that pass one, and the kind-detection sets that only
// choose a refused literal's kind and its message. None of these sets passes
// a project value (LIT-18).
// ---------------------------------------------------------------------------

import { SEGMENT_CONFIG } from './constant-rules.constant.mjs'
import { MAGIC_NUMBER_ALLOWLIST } from './rule-sets.constant.mjs'

// The kinds of a refused literal (LIT-01, LIT-02, LIT-13, LIT-14), and the
// kinds the literals contract may give a home (LIT-27).
export const LITERAL_KIND = Object.freeze({
  ARRAY_ELEMENT: 'array-element',
  CALL_ARGUMENT: 'call-argument',
  CLASS_STRING: 'class-string',
  COMPARISON: 'comparison',
  CONDITIONAL_OR_CONCAT: 'conditional-or-concat',
  COPY: 'copy',
  CSS_VALUE: 'css-value',
  DEFAULT_VALUE: 'default-value',
  ELEMENT_ACCESS_KEY: 'element-access-key',
  ENV_VAR_OR_CAPS_KEY: 'env-var-or-caps-key',
  ERROR_CODE: 'error-code',
  ERROR_MESSAGE: 'error-message',
  EVENT_NAME: 'event-name',
  HTTP_HEADER_OR_METHOD: 'http-header-or-method',
  I18N_KEY_UNTYPED: 'i18n-key-untyped',
  JSX_PROP: 'jsx-prop',
  JSX_TEXT: 'jsx-text',
  LOCAL_CONST: 'local-const',
  LOG_MESSAGE: 'log-message',
  MODULE_CONST: 'module-const',
  NUMBER: 'number',
  OBJECT_VALUE: 'object-value',
  OTHER: 'other',
  QUOTED_KEY: 'quoted-key',
  RAW_COLOUR: 'raw-colour',
  RETURN_VALUE: 'return-value',
  ROUTE_PATH: 'route-path',
  RUNTIME_VALUE_IN_TYPE_FILE: 'runtime-value-in-type-file',
  SEPARATOR: 'separator',
  STORAGE_KEY: 'storage-key',
  SWITCH_CASE: 'switch-case',
  TAGGED_TEMPLATE: 'tagged-template',
  TYPE_LITERAL_OUTSIDE_TYPE_FILE: 'type-literal-outside-type-file',
  URL: 'url'
})

// ---------------------------------------------------------------------------
// Syntax that passes a literal.
// ---------------------------------------------------------------------------

// The calls whose first argument is a module specifier (LIT-03).
export const MODULE_FUNCTIONS = new Set(['require'])
export const MODULE_METHODS = new Set([
  'doMock',
  'importActual',
  'importMock',
  'mock',
  'unmock'
])
export const MODULE_OBJECTS = new Set(['jest', 'vi'])

// The translator's call and the property of its one object that holds the key
// (LIT-07; ITranslateParams of packages/i18n).
export const TRANSLATE_FUNCTION = 't'
export const TRANSLATION_KEY_PROPERTY = 'key'

// The exports Next.js reads statically, before the module runs (LIT-09): the
// segment config, and the `config` of a middleware or a proxy.
export const STATIC_FRAMEWORK_EXPORTS = new Set([...SEGMENT_CONFIG, 'config'])

export const COMPARISON_OPERATORS = new Set(['!=', '!==', '==', '==='])
export const FALLBACK_OPERATORS = new Set(['??', '||'])
export const TYPEOF_OPERATOR = 'typeof'
export const MINUS_OPERATOR = '-'

// The numbers that pass everywhere, JSX included (LIT-02): the allowlist the
// core rule held, which the family takes over.
export const NUMBER_PASSES = new Set(MAGIC_NUMBER_ALLOWLIST)

// The JSX idiom for a space between inline elements (LIT-12).
export const JSX_SPACE = ' '

// ---------------------------------------------------------------------------
// The vocabularies a platform closes, which pass a literal (LIT-10, LIT-11).
// A test pins each one to its platform.
// ---------------------------------------------------------------------------

export const ROLE_ATTRIBUTES = new Set(['accessibilityRole', 'role'])
export const ARIA_PREFIX = 'aria-'

// The modules of Next.js's font loaders, whose call options its compiler reads
// as written literals only (LIT-09).
export const FONT_LOADER_MODULE = /^next\/font\//u

// The nodes a literal sits in on its way up to the call it is an option of.
export const OPTION_HOLDERS = new Set(['ArrayExpression', 'ObjectExpression', 'Property'])
// The WAI-ARIA value types, as aria-query names them, whose values are a
// closed vocabulary.
export const ARIA_CLOSED_TYPES = new Set(['boolean', 'token', 'tokenlist', 'tristate'])

const BUTTON_TYPES = ['button', 'reset', 'submit']
const INPUT_TYPES = [
  'checkbox',
  'color',
  'date',
  'datetime-local',
  'email',
  'file',
  'hidden',
  'image',
  'month',
  'number',
  'password',
  'radio',
  'range',
  'search',
  'tel',
  'text',
  'time',
  'url',
  'week'
]

export const PLATFORM_VOCABULARY = Object.freeze({
  autoCapitalize: ['characters', 'none', 'sentences', 'words'],
  autoComplete: [
    'additional-name',
    'address-level1',
    'address-level2',
    'address-level3',
    'address-level4',
    'address-line1',
    'address-line2',
    'address-line3',
    'bday',
    'bday-day',
    'bday-month',
    'bday-year',
    'cc-additional-name',
    'cc-csc',
    'cc-exp',
    'cc-exp-month',
    'cc-exp-year',
    'cc-family-name',
    'cc-given-name',
    'cc-name',
    'cc-number',
    'cc-type',
    'country',
    'country-name',
    'current-password',
    'email',
    'family-name',
    'given-name',
    'honorific-prefix',
    'honorific-suffix',
    'impp',
    'language',
    'name',
    'new-password',
    'nickname',
    'off',
    'on',
    'one-time-code',
    'organization',
    'organization-title',
    'photo',
    'postal-code',
    'sex',
    'street-address',
    'tel',
    'tel-area-code',
    'tel-country-code',
    'tel-extension',
    'tel-local',
    'tel-national',
    'transaction-amount',
    'transaction-currency',
    'url',
    'username',
    'webauthn'
  ],
  enterKeyHint: ['done', 'enter', 'go', 'next', 'previous', 'search', 'send'],
  inputMode: ['decimal', 'email', 'none', 'numeric', 'search', 'tel', 'text', 'url'],
  keyboardType: [
    'ascii-capable',
    'decimal-pad',
    'default',
    'email-address',
    'name-phone-pad',
    'number-pad',
    'numbers-and-punctuation',
    'numeric',
    'phone-pad',
    'twitter',
    'url',
    'visible-password',
    'web-search'
  ],
  rel: [
    'alternate',
    'author',
    'bookmark',
    'external',
    'help',
    'license',
    'me',
    'next',
    'nofollow',
    'noopener',
    'noreferrer',
    'opener',
    'prev',
    'search',
    'tag'
  ],
  returnKeyType: [
    'default',
    'done',
    'emergency-call',
    'go',
    'google',
    'join',
    'next',
    'none',
    'previous',
    'route',
    'search',
    'send',
    'yahoo'
  ],
  target: ['_blank', '_parent', '_self', '_top'],
  textContentType: [
    'addressCity',
    'addressCityAndState',
    'addressState',
    'countryName',
    'creditCardNumber',
    'emailAddress',
    'familyName',
    'fullStreetAddress',
    'givenName',
    'jobTitle',
    'location',
    'middleName',
    'name',
    'namePrefix',
    'nameSuffix',
    'newPassword',
    'nickname',
    'none',
    'oneTimeCode',
    'organizationName',
    'password',
    'postalCode',
    'streetAddressLine1',
    'streetAddressLine2',
    'sublocality',
    'telephoneNumber',
    'URL',
    'username'
  ],
  type: [...BUTTON_TYPES, ...INPUT_TYPES]
})

// ---------------------------------------------------------------------------
// Copy (LIT-14, the semantics of Certifipago's local/no-ui-literal).
// ---------------------------------------------------------------------------

export const UI_TEXT_ATTRIBUTES = new Set([
  'accessibilityHint',
  'accessibilityLabel',
  'alt',
  'aria-description',
  'aria-label',
  'aria-placeholder',
  'aria-roledescription',
  'aria-valuetext',
  'label',
  'placeholder',
  'title'
])
export const UI_COPY_NAME =
  /(?:label|title|message|text|placeholder|hint|description|heading|caption)$/iu
export const WORD = /\p{L}{2,}/u
export const READS_AS_COPY = /^\p{Lu}\p{Ll}|\s|\P{ASCII}/u
export const APP_SOURCE = /(?:^|\/)apps\/[^/]+\/src\/(.+)$/u
export const VIEW_FILE = /\.tsx$/u
// A style file holds no copy: its strings are classes and style values.
export const STYLE_FILE = /\.style\.[cm]?[jt]sx?$/u

// ---------------------------------------------------------------------------
// The kind-detection sets: they choose a refused literal's kind, and pass
// nothing (LIT-18).
// ---------------------------------------------------------------------------

export const STORAGE_CALLS = new Set([
  'deleteItemAsync',
  'getItem',
  'getItemAsync',
  'mergeItem',
  'removeItem',
  'setItem',
  'setItemAsync'
])
export const EVENT_CALLS = new Set([
  'addEventListener',
  'addListener',
  'dispatchEvent',
  'emit',
  'off',
  'on',
  'once',
  'removeEventListener'
])
// The template's console seam, `hostConsole`, is the one project name here.
export const LOG_OBJECTS = new Set(['console', 'hostConsole', 'logger'])
export const HEADER_CALLS = new Set(['append', 'delete', 'get', 'has', 'set'])
export const HEADER_OBJECTS = new Set(['headers'])
export const CLASS_HELPERS = new Set(['clsx', 'cn', 'cva', 'tv', 'twMerge'])
export const ROUTER_CALLS = new Set([
  'navigate',
  'permanentRedirect',
  'prefetch',
  'push',
  'redirect',
  'replace',
  'revalidatePath'
])
// The object a navigation is called on: `router`, `appRouter`.
export const ROUTER_OBJECT = /router$/iu
export const ENV_OBJECTS = new Set(['env'])
export const CLASS_ATTRIBUTE = 'className'
export const ERROR_CODE_PROPERTY = 'code'
export const ERROR_CONSTRUCTOR = /Error$/u
export const CSS_PROPERTIES = new Set([
  'alignItems',
  'alignSelf',
  'aspectRatio',
  'bottom',
  'display',
  'flexDirection',
  'flexWrap',
  'fontFamily',
  'fontWeight',
  'height',
  'justifyContent',
  'left',
  'maxHeight',
  'maxWidth',
  'minHeight',
  'minWidth',
  'objectFit',
  'overflow',
  'pointerEvents',
  'position',
  'resizeMode',
  'right',
  'textAlign',
  'top',
  'transform',
  'width'
])

export const ROUTE_PATH_TEXT = /^\/[\w\-/[\]().:]*$/u
export const URL_TEXT = /^[a-z][a-z0-9+.-]*:\/\//iu
export const CAPS_KEY = /^[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+$/u
export const DOTTED_KEY = /^[a-z][A-Za-z0-9]*(?:\.[A-Za-z0-9_]+)+$/u
// A string made only of whitespace, punctuation or symbols, a template's
// text included: a format, which gets a name (LIT-12).
export const SEPARATOR_TEXT = /^[\s\p{P}\p{S}]+$/u
export const SUBSTITUTION = '${…}'

// A template literal, as a value and as a type, both made of text parts and
// substitutions (LIT-01).
export const TEMPLATE_TYPE_NODE = 'TSTemplateLiteralType'
export const TEMPLATE_NODES = new Set(['TemplateLiteral', TEMPLATE_TYPE_NODE])

// ---------------------------------------------------------------------------
// Where a refused literal goes (LIT-22).
// ---------------------------------------------------------------------------

// The segments of an app file's path before its src/ tree: apps/<app>/src.
export const APP_SOURCE_PARTS = 3
// The folder of the apps, the first segment of an app file's path.
export const APPS_FOLDER = 'apps'
// What joins the segments of a catalog key path.
export const KEY_SEPARATOR = '.'
// A constant file of an app or a package, TypeScript or a plain module.
export const CONSTANT_FILE = /\.constant\.(?:ts|mjs)$/u

export const CONSTANT_SUFFIX = '.constant.ts'
// A layer that holds constants only allows these suffixes and no other.
export const CONSTANTS_ONLY_SUFFIXES = new Set(['.constant.ts', '.type.ts'])
// The kind that moves to a type file: a literal type; a value found in a type
// file moves to a constant file like any other value.
export const TYPE_KINDS = new Set([LITERAL_KIND.TYPE_LITERAL_OUTSIDE_TYPE_FILE])

// The kinds that move to a style file: a block's look.
export const STYLE_KINDS = new Set([LITERAL_KIND.CLASS_STRING, LITERAL_KIND.CSS_VALUE])

// A style file of an app.
export const STYLE_FILE_NAME = /\.style\.ts$/u
