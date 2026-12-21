// ---------------------------------------------------------------------------
// The cases of local/no-dynamic-inner-html (./inner-html.detect.mjs), run by
// ./index.test.mjs through `registerNoDynamicInnerHtmlCases`.
//
// The rule judges the value of every `dangerouslySetInnerHTML`, a JSX
// attribute or a key of an object literal (the props of createElement): it
// passes only a value built from literals and constants. The valid cases
// start with the template's own use, the root layout's two pre-paint
// scripts, each an ALL_CAPS constant imported from a *.constant module.
// ---------------------------------------------------------------------------

import { describe, test } from 'node:test'

import { RuleTester } from 'eslint'
import tseslint from 'typescript-eslint'

import localRules from './index.mjs'

const RULE = 'no-dynamic-inner-html'
const FILENAME = 'apps/web/src/components/Note/Note.component.tsx'
const REFUSED = [{ messageId: 'dynamicInnerHtml' }]

const html = ({ value }) => `<div dangerouslySetInnerHTML={{ __html: ${value} }} />`

const component = ({ body = [], imports = [], params = '', value }) =>
  [
    ...imports,
    `export const Note = (${params}) => {`,
    ...body,
    `  return ${html({ value })}`,
    '}'
  ].join('\n')

const valid = ({ name, code }) => ({ code, filename: FILENAME, name })

const invalid = ({ name, code }) => ({
  code,
  errors: REFUSED,
  filename: FILENAME,
  name
})

const VALID = [
  valid(
    { name: "the root layout's pre-paint scripts pass on their own shape",
    code: [
      "import { NO_FLASH_LOCALE_SCRIPT } from '@/i18n/noFlashLocale.constant'",
      "import { NO_FLASH_THEME_SCRIPT } from '@/lib/theme/noFlashTheme.constant'",
      'export const Head = () => (',
      '  <head>',
      '    <script dangerouslySetInnerHTML={{ __html: NO_FLASH_THEME_SCRIPT }} />',
      '    <script dangerouslySetInnerHTML={{ __html: NO_FLASH_LOCALE_SCRIPT }} />',
      '  </head>',
      ')'
    ].join('\n') }
  ),
  valid({ name: 'a string literal passes', code: component({ value: "'<b>Note</b>'" }) }),
  valid(
    { name: 'a template literal of an imported constant passes',
    code: component({
      imports: ["import { APP_NAME } from '@app/i18n'"],
      value: '`<b>${APP_NAME}</b>`'
    }) }
  ),
  valid(
    { name: 'a local const built from literals, constants, join and JSON.stringify passes',
    code: [
      "import { SUPPORTED_LANGUAGES } from '@app/i18n'",
      'const SCRIPT = [',
      "  '(function(){',",
      '  `var s=${JSON.stringify(SUPPORTED_LANGUAGES)};`,',
      "  '})();'",
      "].join('')",
      `export const Head = () => <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />`
    ].join('\n') }
  ),
  valid(
    { name: 'an enum member, imported or local, passes',
    code: [
      "import { ThemeEnum } from '@app/tokens'",
      "enum MarkEnum { BOLD = '<b>' }",
      `export const Note = () => ${html({ value: '`${MarkEnum.BOLD}${ThemeEnum.LIGHT}`' })}`
    ].join('\n') }
  ),
  valid(
    { name: 'a concatenation of constants passes',
    code: component({
      imports: ["import { NOTE_TITLE } from '@/components/Note/Note.constant'"],
      value: "'<b>' + NOTE_TITLE + '</b>'"
    }) }
  ),
  valid(
    { name: 'a member of a local as-const object passes',
    code: component({
      body: ["  const COPY = { bold: '<b>Note</b>' } as const"],
      value: 'COPY.bold'
    }) }
  ),
  valid(
    { name: 'a namespace import read by an ALL_CAPS name passes',
    code: component({
      imports: ["import * as NOTE from '@/components/Note/Note.constant'"],
      value: 'NOTE.NOTE_TITLE'
    }) }
  ),
  valid(
    { name: 'a choice between two constants passes, whatever chooses',
    code: component({
      imports: [
        "import { DARK_NOTE, LIGHT_NOTE } from '@/components/Note/Note.constant'"
      ],
      params: '{ isDark }: { isDark: boolean }',
      value: 'isDark ? DARK_NOTE : LIGHT_NOTE'
    }) }
  ),
  valid(
    { name: 'the props of createElement with a constant __html pass',
    code: [
      "import { createElement } from 'react'",
      "export const note = createElement('div', { dangerouslySetInnerHTML: { __html: '<b>Note</b>' } })"
    ].join('\n') }
  ),
  valid(
    { name: 'a type, a read and a destructuring of the prop are not judged',
    code: [
      'interface INoteProps { dangerouslySetInnerHTML?: { __html: string } }',
      'export const read = (props: INoteProps) => props.dangerouslySetInnerHTML',
      'export const take = ({ dangerouslySetInnerHTML }: INoteProps) => dangerouslySetInnerHTML'
    ].join('\n') }
  )
]

const INVALID = [
  invalid(
    { name: 'a prop is refused',
    code: component({ params: '{ bio }: { bio: string }', value: 'bio' }) }
  ),
  invalid(
    { name: 'a member of the props is refused',
    code: component({ params: 'props: { bio: string }', value: 'props.bio' }) }
  ),
  invalid(
    { name: 'a value a hook returns is refused',
    code: component({ body: ['  const bio = useBio()'], value: 'bio' }) }
  ),
  invalid(
    { name: 'a sanitized value is refused: a call is no constant',
    code: component({ params: '{ bio }: { bio: string }', value: 'sanitize(bio)' }) }
  ),
  invalid(
    { name: 'a template literal with a dynamic part is refused',
    code: component({ params: '{ name }: { name: string }', value: '`<b>${name}</b>`' }) }
  ),
  invalid(
    { name: 'an ALL_CAPS local const built from a prop is refused',
    code: component({
      body: ['  const BIO = props.bio'],
      params: 'props: { bio: string }',
      value: 'BIO'
    }) }
  ),
  invalid(
    { name: 'an ALL_CAPS parameter is refused',
    code: component({ params: '{ BIO }: { BIO: string }', value: 'BIO' }) }
  ),
  invalid(
    { name: 'a let is refused, even of a literal',
    code: component({ body: ["  let NOTE = '<b>Note</b>'"], value: 'NOTE' }) }
  ),
  invalid(
    { name: 'an imported binding not named as a constant is refused',
    code: component({
      imports: ["import { noteHtml } from '@/components/Note/Note.constant'"],
      value: 'noteHtml'
    }) }
  ),
  invalid(
    { name: 'a local array that can be mutated is refused',
    code: component({
      body: ["  const PARTS = ['<b>']", '  PARTS.push(name)'],
      params: '{ name }: { name: string }',
      value: "PARTS.join('')"
    }) }
  ),
  invalid(
    { name: 'a global is refused',
    code: component({ value: 'window.location.hash' }) }
  ),
  invalid(
    { name: 'a member read by a dynamic key is refused',
    code: component({
      body: ["  const COPY = { bold: '<b>Note</b>' } as const"],
      params: '{ key }: { key: "bold" }',
      value: 'COPY[key]'
    }) }
  ),
  invalid(
    { name: 'JSON.stringify of a prop is refused',
    code: component({ params: '{ bio }: { bio: string }', value: 'JSON.stringify(bio)' }) }
  ),
  invalid(
    { name: 'an object spread into the attribute value is refused',
    code: [
      'export const Note = ({ inner }: { inner: { __html: string } }) => (',
      "  <div dangerouslySetInnerHTML={{ ...inner, __html: '<b>Note</b>' }} />",
      ')'
    ].join('\n') }
  ),
  invalid(
    { name: 'an object passed as a value is refused',
    code: [
      'export const Note = ({ inner }: { inner: { __html: string } }) => (',
      '  <div dangerouslySetInnerHTML={inner} />',
      ')'
    ].join('\n') }
  ),
  invalid(
    { name: 'an attribute with no value is refused',
    code: 'export const Note = () => <div dangerouslySetInnerHTML />' }
  ),
  invalid(
    { name: 'the props of createElement with a dynamic __html are refused',
    code: [
      "import { createElement } from 'react'",
      'export const note = (bio: string) =>',
      "  createElement('div', { dangerouslySetInnerHTML: { __html: bio } })"
    ].join('\n') }
  )
]

export const registerNoDynamicInnerHtmlCases = () => {
  RuleTester.describe = describe
  RuleTester.it = test
  RuleTester.itOnly = test.only

  new RuleTester({
    languageOptions: {
      ecmaVersion: 'latest',
      parser: tseslint.parser,
      parserOptions: { ecmaFeatures: { jsx: true } },
      sourceType: 'module'
    }
  }).run(RULE, localRules.rules[RULE], { invalid: INVALID, valid: VALID })
}
