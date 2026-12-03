// ---------------------------------------------------------------------------
// The cases of local/screen-imports-templates and local/template-imports-ui
// (./screen-templates.detect.mjs), run by ./index.test.mjs through
// `registerScreenTemplatesCases`.
//
// The rule cases lint paths of this repository's two apps, judged by a
// scratch tree passed as the rules' workspaceRoot: the mobile app has a
// templates folder there and the web app has none. Their files do not exist;
// only the folder is read. The repository case lints every real screen and
// template file with the rules, judged by the repository itself.
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { after, describe, test } from 'node:test'

import { Linter, RuleTester } from 'eslint'
import tseslint from 'typescript-eslint'

import localRules from './index.mjs'
import {
  isScreenFile,
  templateOf,
  TEMPLATE_FINDING
} from './screen-templates.detect.mjs'

const REPO_ROOT = fileURLToPath(new URL('..', import.meta.url))
const {
  SCREEN_ELEMENT,
  SCREEN_IMPORTS_COMPONENT,
  SCREEN_WITHOUT_COMPONENT,
  SCREEN_WITHOUT_TEMPLATE,
  TEMPLATE_IMPORT
} = TEMPLATE_FINDING

const MOBILE = 'apps/mobile/src'
const WEB = 'apps/web/src'
const TEMPLATED_ROOT = mkdtempSync(join(tmpdir(), 'screen-templates-'))
mkdirSync(join(TEMPLATED_ROOT, MOBILE, 'components/templates'), {
  recursive: true
})
after(() => rmSync(TEMPLATED_ROOT, { recursive: true }))

const at = ({ code, name, path }) => ({
  code,
  filename: join(REPO_ROOT, path),
  name,
  options: [{ workspaceRoot: TEMPLATED_ROOT }]
})

const refused = ({ code, kinds, name, path }) => ({
  ...at({ code, name, path }),
  errors: kinds.map((messageId) => ({ messageId }))
})

const SCREEN = `${MOBILE}/screens/Settings/Settings.screen.tsx`
const WEB_SCREEN = `${WEB}/screens/Settings/Settings.screen.tsx`
const TEMPLATE = `${MOBILE}/components/templates/InfoTemplate/InfoTemplate.component.tsx`

const SCREEN_CASES = {
  invalid: [
    refused({
      code: [
        "import { Button } from '@/components/ui/Button'",
        "import * as ScreenTemplate from '@/components/templates/ScreenTemplate'",
        'export const SettingsScreen = () => <ScreenTemplate.Root><Button /></ScreenTemplate.Root>'
      ].join('\n'),
      kinds: [SCREEN_IMPORTS_COMPONENT, SCREEN_ELEMENT],
      name: 'a screen that imports a ui block is refused',
      path: SCREEN
    }),
    refused({
      code: [
        "import { SettingsList } from '@/screens/Settings/components/SettingsList'",
        'export const SettingsScreen = () => <SettingsList />'
      ].join('\n'),
      kinds: [SCREEN_WITHOUT_TEMPLATE],
      name: 'a screen that renders no template at its root is refused',
      path: SCREEN
    }),
    refused({
      code: [
        "import { memo } from 'react'",
        'export const SettingsScreen = memo(() => <div />)',
        'const ProfileScreen = () => <div />',
        'export { ProfileScreen }'
      ].join('\n'),
      kinds: [SCREEN_WITHOUT_TEMPLATE, SCREEN_WITHOUT_TEMPLATE],
      name: 'a screen exported through memo or a later export is judged',
      path: SCREEN
    }),
    refused({
      code: [
        "import { View } from 'react-native'",
        "import * as ScreenTemplate from '@/components/templates/ScreenTemplate'",
        'const SettingsScreen = () => (',
        '  <ScreenTemplate.Root>',
        '    <div />',
        '    <View />',
        '  </ScreenTemplate.Root>',
        ')',
        'export default SettingsScreen'
      ].join('\n'),
      kinds: [SCREEN_ELEMENT, SCREEN_ELEMENT],
      name: 'a screen that renders its own element inside its template is refused',
      path: SCREEN
    }),
    refused({
      code: "export const SETTINGS_TITLE = 'Settings'",
      kinds: [SCREEN_WITHOUT_COMPONENT],
      name: 'a screen file with no component is refused',
      path: SCREEN
    })
  ],
  valid: [
    at({
      code: [
        "import { Suspense } from 'react'",
        "import * as ScreenTemplate from '@/components/templates/ScreenTemplate'",
        "import { AboutLinks } from '@/screens/About/components/AboutLinks'",
        'export const AboutScreen = () => {',
        '  if (!ready) return null',
        '  return (',
        '    <ScreenTemplate.Root>',
        '      <Suspense fallback={null}>',
        '        <>',
        '          <AboutLinks />',
        '        </>',
        '      </Suspense>',
        '    </ScreenTemplate.Root>',
        '  )',
        '}'
      ].join('\n'),
      name: 'a screen that renders a template passes',
      path: `${MOBILE}/screens/About/About.screen.tsx`
    }),
    at({
      code: [
        "import { Button } from '@/components/ui/Button'",
        'export const SettingsScreen = () => <Button />'
      ].join('\n'),
      name: 'an app without templates is not judged',
      path: WEB_SCREEN
    })
  ]
}

const TEMPLATE_CASES = {
  invalid: [
    refused({
      code: [
        "import { useItemsQuery } from '@/services/Items/useItemsQuery.hook'",
        "import { useSessionStore } from '@/stores/session.store'",
        "import { useAppTranslator } from '@/lib/i18n/useAppTranslator.hook'",
        "import { useAppRouter } from '@/lib/routing/useAppRouter.hook'",
        "import { Linking } from 'react-native'"
      ].join('\n'),
      kinds: [
        TEMPLATE_IMPORT,
        TEMPLATE_IMPORT,
        TEMPLATE_IMPORT,
        TEMPLATE_IMPORT,
        TEMPLATE_IMPORT
      ],
      name: 'a template that imports a data, copy or routing module is refused',
      path: TEMPLATE
    }),
    refused({
      code: "import { SCREEN_TEMPLATE } from '@/components/templates/ScreenTemplate/ScreenTemplate.style'",
      kinds: [TEMPLATE_IMPORT],
      name: "a template that reaches another template's files is refused",
      path: TEMPLATE
    }),
    refused({
      code: "import { useSessionStore } from '@/stores/session.store'",
      kinds: [TEMPLATE_IMPORT],
      name: "a template's hooks and a host primitive are judged",
      path: `${MOBILE}/components/templates/InfoTemplate/hooks/useInfoTemplate.hook.ts`
    }),
    refused({
      code: "import { ScrollView, View } from 'react-native'",
      kinds: [TEMPLATE_IMPORT],
      name: "a template's hooks and a host primitive are judged",
      path: TEMPLATE
    })
  ],
  valid: [
    at({
      code: [
        "import { useState } from 'react'",
        "import { View } from 'react-native'",
        "import type { ScrollView } from 'react-native'",
        "import { ScreenHeader } from '@/components/ui/ScreenHeader'",
        "import { INFO_TEMPLATE } from '@/components/templates/InfoTemplate/InfoTemplate.style'",
        "import type { IItem } from '@app/core'"
      ].join('\n'),
      name: 'a template that composes ui blocks passes',
      path: TEMPLATE
    }),
    at({
      code: "import * as ScreenTemplate from '@/components/templates/ScreenTemplate'",
      name: 'a preset that builds on the base template through its barrel passes',
      path: TEMPLATE
    }),
    at({
      code: "import { AuthFieldKindEnum } from '@app/ui-contracts'",
      name: 'a template that reads its contract from the contracts package passes',
      path: TEMPLATE
    }),
    at({
      code: "import { useAppTranslator } from '@/lib/i18n/useAppTranslator.hook'",
      name: 'a template test is not judged',
      path: `${MOBILE}/components/templates/InfoTemplate/__tests__/InfoTemplate.component.test.tsx`
    })
  ]
}

// Every file under `dir`, as repository paths with forward slashes.
const filesUnder = (dir) =>
  readdirSync(join(REPO_ROOT, dir), {
    recursive: true,
    withFileTypes: true
  })
    .filter((entry) => entry.isFile())
    .map((entry) =>
      relative(REPO_ROOT, join(entry.parentPath, entry.name))
        .split(sep)
        .join('/')
    )

const registerRepositoryCase = () => {
  describe('screen-templates on the repository', () => {
    test('the screens of the repository import only templates', () => {
      const linter = new Linter({ configType: 'flat' })
      const config = {
        files: ['**/*.{ts,tsx}'],
        languageOptions: {
          ecmaVersion: 'latest',
          parser: tseslint.parser,
          parserOptions: { ecmaFeatures: { jsx: true } },
          sourceType: 'module'
        },
        plugins: { local: localRules },
        rules: {
          'local/screen-imports-templates': 'error',
          'local/template-imports-ui': 'error'
        }
      }
      const judged = ['apps/mobile/src', 'apps/web/src']
        .flatMap(filesUnder)
        .filter((path) => isScreenFile({ path }) || templateOf({ path }))

      assert.ok(judged.length > 0, 'no screen or template file was found')
      const findings = judged.flatMap((path) =>
        linter
          .verify(readFileSync(join(REPO_ROOT, path), 'utf8'), config, {
            filename: join(REPO_ROOT, path)
          })
          .map(({ message }) => `${path}: ${message}`)
      )
      assert.deepEqual(findings, [])
    })
  })
}

export const registerScreenTemplatesCases = () => {
  RuleTester.describe = describe
  RuleTester.it = test
  const tester = new RuleTester({
    languageOptions: {
      ecmaVersion: 'latest',
      parser: tseslint.parser,
      parserOptions: { ecmaFeatures: { jsx: true } },
      sourceType: 'module'
    }
  })
  tester.run(
    'screen-imports-templates',
    localRules.rules['screen-imports-templates'],
    SCREEN_CASES
  )
  tester.run(
    'template-imports-ui',
    localRules.rules['template-imports-ui'],
    TEMPLATE_CASES
  )
  registerRepositoryCase()
}
