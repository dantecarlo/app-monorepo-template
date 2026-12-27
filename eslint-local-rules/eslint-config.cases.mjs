// ---------------------------------------------------------------------------
// The cases of the ESLint config itself, run by ./index.test.mjs through
// `registerEslintConfigCases` (SEAM-09, SEAM-10).
//
// The fixture apps under __fixtures__/apps/, and the fixture package under
// __fixtures__/packages/, are linted through the config eslint.config.mjs
// builds, for the __fixtures__/ folder instead of the repository's: the
// config reads the workspaces of that folder, and every file is linted under
// the path it stands for, `apps/<fixture>/…` or `packages/<fixture>/…`.
// Nothing in the config names a fixture, so each one is judged exactly as a
// new app or package would be. The detection and load cases build scratch
// trees; the case of packages/tokens reads the repository's own config.
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'

import { ESLint } from 'eslint'
import tseslint from 'typescript-eslint'

import { createConfig } from '../eslint.config.mjs'
import { handOverGaps } from './hand-over.detect.mjs'
import localRules from './index.mjs'
import { placedConstantsOf } from './constant-placement.rule.mjs'
import { readFrameworks } from '../scripts/eslint-config.detect.mjs'
import { withScratchTree } from '../scripts/gate/scratch.mjs'

const REPO_ROOT = fileURLToPath(new URL('..', import.meta.url))
const FIXTURE_ROOT = fileURLToPath(
  new URL('__fixtures__/', import.meta.url)
)
const SCRATCH_PREFIX = 'eslint-config-'

const WARNING = 1
const ERROR = 2

const finding = ({ ruleId, severity }) => `${severity} ${ruleId}`

const fixtureLinter = { current: null }

const linter = () => {
  fixtureLinter.current ??= new ESLint({
    cwd: REPO_ROOT,
    overrideConfig: createConfig({ workspaceRoot: FIXTURE_ROOT }),
    overrideConfigFile: true
  })
  return fixtureLinter.current
}

// `[{ messages, path }]`: every message ESLint reports on each fixture
// path (`apps/<fixture>/…`, the file under __fixtures__/ of that path, or the
// text `texts` gives for it: a fixture no committed file may hold, such as
// an inline directive, which verify:no-force refuses in any tracked file).
export const lintFixtureMessages = async ({ paths, texts = {} }) =>
  Promise.all(
    paths.map(async (path) => {
      const [result] = await linter().lintText(
        texts[path] ?? readFileSync(join(FIXTURE_ROOT, path), 'utf8'),
        { filePath: join(REPO_ROOT, path) }
      )
      return { messages: result.messages, path }
    })
  )

// `{ path: ['<severity> <rule>', …] }`, every message of each file, sorted;
// a parse error shows as `2 null`.
const lintFixture = async ({ paths, texts }) =>
  Object.fromEntries(
    (await lintFixtureMessages({ paths, texts })).map(({ messages, path }) => [
      path,
      messages.map(finding).sort()
    ])
  )

const inFixture = ({ path }) => `apps/fixture/src/${path}`

// One case per rule family the fixture app inherits: each file breaks one
// family, and nothing else reports on it.
const FAMILY_CASES = [
  {
    expected: {
      [inFixture({ path: 'helpers/greeting.type.ts' })]: [
        `${ERROR} @typescript-eslint/naming-convention`
      ]
    },
    name: 'a new app inherits the base rules'
  },
  {
    expected: {
      [inFixture({ path: 'components/Card/Card.component.tsx' })]: [
        `${ERROR} react/jsx-sort-props`
      ]
    },
    name: 'a new app that declares react inherits the React rules'
  },
  {
    expected: {
      [inFixture({ path: 'components/ui/statusDot/StatusDot.component.tsx' })]: [
        `${ERROR} check-file/folder-naming-convention`
      ],
      [inFixture({ path: 'helpers/format.ts' })]: [
        `${ERROR} check-file/filename-naming-convention`
      ]
    },
    name: 'a new app inherits the filename and folder rules'
  },
  {
    expected: {
      [inFixture({ path: 'screens/Home/Home.style.ts' })]: [
        `${ERROR} local/style-positions-only`,
        `${ERROR} local/style-token-values`
      ],
      [inFixture({ path: 'screens/Home/homeVariants.helper.ts' })]: [
        `${ERROR} local/dependency-seam`,
        `${ERROR} local/ui-kit-boundary`
      ]
    },
    name: 'a new app inherits the styling pillar'
  },
  {
    expected: {
      [inFixture({ path: 'components/Counter/Counter.component.tsx' })]: [
        `${ERROR} no-restricted-syntax`
      ]
    },
    name: 'a new app inherits the logic-in-hook rules'
  },
  {
    expected: {
      [inFixture({ path: 'components/Badge/Badge.component.tsx' })]: [
        `${ERROR} local/constant-placement`,
        `${ERROR} local/type-placement`
      ]
    },
    name: 'a new app inherits the placement rules'
  },
  {
    expected: {
      [inFixture({ path: 'components/Note/Note.component.tsx' })]: [
        `${ERROR} local/no-dynamic-inner-html`
      ]
    },
    name: 'a new app inherits the inner-HTML rule'
  },
  {
    // noInlineConfig turns the directive into a warning of its own (no rule
    // id), and the rules it names still report. The text is built here: no
    // tracked file may hold the directive.
    expected: {
      [inFixture({ path: 'helpers/silenced.helper.ts' })]: [
        `${WARNING} null`,
        `${ERROR} func-style`,
        `${ERROR} local/no-inline-directive`,
        `${ERROR} no-restricted-syntax`
      ]
    },
    name: 'an inline directive is refused and silences nothing',
    texts: {
      [inFixture({ path: 'helpers/silenced.helper.ts' })]: [
        ['//', 'eslint-disable-next-line func-style'].join(' '),
        'export function silenced() {',
        '  return null',
        '}',
        ''
      ].join('\n')
    }
  },
  {
    expected: {
      [inFixture({ path: 'components/ui/Panel/Panel.component.tsx' })]: [
        `${ERROR} local/no-jsx-spread`
      ]
    },
    name: 'a ui block that spreads its props is refused'
  },
  {
    expected: {
      [inFixture({ path: 'helpers/counter.helper.ts' })]: [
        `${ERROR} local/no-let`
      ]
    },
    name: 'a new app inherits the hardening rules'
  },
  {
    expected: {
      'eslint-local-rules/empty.detect.mjs': [`${ERROR} local/no-loop`],
      'scripts/drain.mjs': [`${ERROR} local/no-loop`],
      'scripts/legacy.mjs': [`${ERROR} no-var`]
    },
    name: 'the root tooling is judged by the hardening rules'
  },
  {
    // The recipe the message of local/no-loop gives an app: no rule of the
    // whole config reports it, and the tooling package's helper is out of an
    // app's seam.
    expected: {
      [inFixture({ path: 'helpers/loadChained.helper.ts' })]: [],
      [inFixture({ path: 'helpers/loadRunner.helper.ts' })]: [
        `${ERROR} local/dependency-seam`
      ]
    },
    name: 'an app awaits in sequence with a reduce, not with the tooling runner',
    texts: {
      [inFixture({ path: 'helpers/loadChained.helper.ts' })]: [
        "import type { ILoadAll } from '@/helpers/loadAll.type'",
        '',
        'export const loadAll = ({ items, load }: ILoadAll): Promise<void> =>',
        '  items.reduce(async (previous, item) => {',
        '    await previous',
        '    await load({ item })',
        '  }, Promise.resolve())',
        ''
      ].join('\n'),
      [inFixture({ path: 'helpers/loadRunner.helper.ts' })]: [
        "import { runSequentially } from '@app/tooling/run-sequentially'",
        '',
        "import type { ILoadAll } from '@/helpers/loadAll.type'",
        '',
        'export const loadAll = ({ items, load }: ILoadAll): Promise<void> =>',
        '  runSequentially({ items, run: load })',
        ''
      ].join('\n')
    }
  },
  {
    expected: {
      'e2e/pages.e2e.ts': [`${ERROR} local/no-loop`]
    },
    name: 'an end-to-end test is judged by the hardening rules',
    texts: {
      'e2e/pages.e2e.ts': [
        "for (const path of ['/', '/about']) console.log(path)",
        ''
      ].join('\n')
    }
  }
]

// The same three files in each fixture app: a route under src/app/, an
// async screen, and a screen with an <img> and a dynamic process.env key.
const ROUTE = 'src/app/page.tsx'
const ASYNC_SCREEN = 'src/screens/Feed/Feed.screen.tsx'
const IMAGE_SCREEN = 'src/screens/Profile/Profile.screen.tsx'

const probes = ({ app, asyncScreen, image, route }) => ({
  [`apps/${app}/${ASYNC_SCREEN}`]: asyncScreen,
  [`apps/${app}/${IMAGE_SCREEN}`]: image,
  [`apps/${app}/${ROUTE}`]: route
})

const FRAMEWORK_CASES = [
  {
    expected: probes({
      app: 'fixture-next',
      asyncScreen: [],
      image: [`${WARNING} @next/next/no-img-element`],
      route: []
    }),
    name: 'an app that declares next gets the Next.js block'
  },
  {
    expected: probes({
      app: 'fixture-expo',
      asyncScreen: [`${ERROR} no-restricted-syntax`],
      image: [`${ERROR} expo/no-dynamic-env-var`],
      route: []
    }),
    name: 'an app that declares expo gets the Expo block'
  },
  {
    expected: probes({
      app: 'fixture',
      asyncScreen: [`${ERROR} no-restricted-syntax`],
      image: [],
      route: [`${ERROR} check-file/filename-naming-convention`]
    }),
    name: 'an app that declares neither next nor expo gets no framework block'
  }
]

// A package that declares react gets the React set, as an app does.
const PACKAGE_CASES = [
  {
    expected: {
      'packages/fixture-react/src/components/Card/Card.component.tsx': [
        `${ERROR} react/jsx-sort-props`
      ]
    },
    name: 'a package that declares react gets the React rules'
  }
]

const registerFixtureCases = () =>
  [...FAMILY_CASES, ...FRAMEWORK_CASES, ...PACKAGE_CASES].forEach(
    ({ expected, name, texts }) =>
      test(name, async () => {
        assert.deepEqual(
          await lintFixture({ paths: Object.keys(expected), texts }),
          expected
        )
      })
  )

// The plugins of the React rule set, and whether a rule is one of theirs and
// on: eslint-config-prettier turns the React formatting rules off in every
// file, which reports nothing.
const REACT_PLUGIN_NAMES = ['jsx-a11y', 'react', 'react-hooks']
const OFF = new Set([0, 'off'])
const isReactRuleOn = ([rule, entry]) =>
  REACT_PLUGIN_NAMES.some((plugin) => rule.startsWith(`${plugin}/`)) &&
  !OFF.has(Array.isArray(entry) ? entry[0] : entry)

const registerTokensCase = () =>
  test('a package that declares no react, packages/tokens among them, gets the Node globals and no React rule', async () => {
    const config = await new ESLint({
      cwd: REPO_ROOT
    }).calculateConfigForFile(
      join(REPO_ROOT, 'packages/tokens/src/tokens.constant.ts')
    )
    const { globals, parserOptions } = config.languageOptions
    assert.deepEqual(
      {
        browser: Object.hasOwn(globals, 'window'),
        jsx: parserOptions?.ecmaFeatures?.jsx === true,
        node: Object.hasOwn(globals, 'process'),
        plugins: Object.keys(config.plugins).filter((name) =>
          REACT_PLUGIN_NAMES.includes(name)
        ),
        rules: Object.entries(config.rules)
          .filter(isReactRuleOn)
          .map(([rule]) => rule)
      },
      { browser: false, jsx: false, node: true, plugins: [], rules: [] }
    )
  })

const manifest = ({ ...fields }) => JSON.stringify({ private: true, ...fields })

const registerDetectionCases = () => {
  test('a framework declared in any dependency field counts, and a folder with no package.json is no app', () => {
    assert.deepEqual(
      withScratchTree({
        files: {
          'apps/admin/package.json': manifest({
            devDependencies: { next: '1' },
            peerDependencies: { react: '1' }
          }),
          'apps/kiosk/package.json': manifest({
            optionalDependencies: { expo: '1' }
          }),
          'apps/notes/README.md': 'A folder with no package.json.',
          'apps/plain/package.json': manifest({
            dependencies: { zod: '1' }
          })
        },
        prefix: SCRATCH_PREFIX,
        use: ({ root }) => readFrameworks({ root })
      }),
      { expo: ['apps/kiosk'], next: ['apps/admin'], react: ['apps/admin'] }
    )
  })

  test('a package that declares react is listed under react, and never under next or expo', () => {
    assert.deepEqual(
      withScratchTree({
        files: {
          'apps/web/package.json': manifest({
            dependencies: { next: '1', react: '1' }
          }),
          'packages/plain/package.json': manifest({
            dependencies: { zod: '1' }
          }),
          'packages/ui/package.json': manifest({
            dependencies: { expo: '1', next: '1' },
            peerDependencies: { react: '1' }
          })
        },
        prefix: SCRATCH_PREFIX,
        use: ({ root }) => readFrameworks({ root })
      }),
      { expo: [], next: ['apps/web'], react: ['apps/web', 'packages/ui'] }
    )
  })

  test('an app package.json that cannot be parsed fails the config load, naming it', () => {
    withScratchTree({
      files: { 'apps/broken/package.json': '{' },
      prefix: SCRATCH_PREFIX,
      use: ({ root }) =>
        assert.throws(
          () => createConfig({ workspaceRoot: root }),
          /apps\/broken\/package\.json cannot be parsed/u
        )
    })
  })

  test('a package package.json that cannot be parsed fails the config load, naming it', () => {
    withScratchTree({
      files: { 'packages/broken/package.json': '{' },
      prefix: SCRATCH_PREFIX,
      use: ({ root }) =>
        assert.throws(
          () => createConfig({ workspaceRoot: root }),
          /packages\/broken\/package\.json cannot be parsed/u
        )
    })
  })

  test('an app package.json that is not a JSON object fails the config load, naming it', () => {
    withScratchTree({
      files: { 'apps/list/package.json': '[]' },
      prefix: SCRATCH_PREFIX,
      use: ({ root }) =>
        assert.throws(
          () => createConfig({ workspaceRoot: root }),
          /apps\/list\/package\.json is not a JSON object/u
        )
    })
  })
}

// The config and the rules it wires: a path under apps/ written with a
// name, a glob or a regular expression (`apps/web`, `apps\/(?:web|…)`).
const CONFIG_SOURCES = [
  'eslint.config.mjs',
  'eslint.rules.mjs',
  'scripts/eslint-config.detect.mjs',
  'eslint-local-rules/index.mjs',
  'eslint-local-rules/dependency-seam.detect.mjs',
  'eslint-local-rules/justifying-comment.detect.mjs',
  'eslint-local-rules/package-src-alias.detect.mjs',
  'eslint-local-rules/style-positioning.detect.mjs',
  'eslint-local-rules/type-placement.detect.mjs',
  'eslint-local-rules/ui-kit.detect.mjs'
]
const NAMED_APP_RE = /apps(?:\/|\\\/)(?:\(\?:)?[a-z]/u

// The gates that walk the apps, which read them from the workspace list of
// scripts/eslint-config.detect.mjs.
const GATE_SOURCES = [
  'scripts/verify-allowlist-freshness.mjs',
  'scripts/verify-maps.mjs',
  'scripts/verify-tests.mjs'
]

const namedApps = ({ paths }) =>
  paths.flatMap((path) =>
    readFileSync(join(REPO_ROOT, path), 'utf8')
      .split(/\r?\n/u)
      .flatMap((line, index) =>
        NAMED_APP_RE.test(line) ? [`${path}:${index + 1}`] : []
      )
  )

const registerNamingCases = () => {
  test('no ESLint config or rule names an app', () => {
    assert.deepEqual(namedApps({ paths: CONFIG_SOURCES }), [])
  })

  test('no gate that walks the apps names one', () => {
    assert.deepEqual(namedApps({ paths: GATE_SOURCES }), [])
  })
}

const VERIFY_MAPS = join(REPO_ROOT, 'scripts/verify-maps.mjs')
// A screen with a magic number, in an app and in a folder that is no app.
const MAGIC_SCREEN =
  'export const wait = () => setTimeout(() => {}, 800)\n'

const registerGateWalkCase = () =>
  test('verify:maps walks every app of the workspace list, and no folder that is no app', () => {
    const result = withScratchTree({
      files: {
        'apps/admin/package.json': manifest({ name: '@app/admin' }),
        'apps/admin/src/screens/Admin/Admin.screen.tsx': MAGIC_SCREEN,
        'apps/notes/src/screens/Notes/Notes.screen.tsx': MAGIC_SCREEN,
        'docs/maps/global-map.md': '# Map\n'
      },
      prefix: SCRATCH_PREFIX,
      use: ({ root }) =>
        spawnSync(process.execPath, [VERIFY_MAPS, '--root', root], {
          encoding: 'utf8'
        })
    })
    // Its walk shows through check (D): the literal audits are the literal
    // family's since harness/literals LIT-20.
    assert.equal(result.status, 1, result.stdout)
    assert.match(
      result.stderr,
      /"apps\/admin\/src\/screens\/Admin" exists on disk but is not referenced/u
    )
    assert.doesNotMatch(result.stderr, /notes/iu)
  })

// LIT-19 and LIT-08: the literal family reaches every app and package by
// pattern, and judges no test.
const FAMILY = ['local/no-magic-value', 'local/no-ui-literal', 'local/style-token-values']
const familyFindings = ({ findings }) =>
  findings.filter((item) => FAMILY.some((rule) => item.endsWith(rule)))

// The findings of one file, by place, rule and message.
const placedFindings = ({ messages }) =>
  messages
    .map(({ column, line, messageId, ruleId }) => `${line}:${column} ${ruleId} ${messageId}`)
    .sort()

// Every file of the fixture app, by its fixture path.
const fixtureAppFiles = () =>
  readdirSync(join(FIXTURE_ROOT, inFixture({ path: '' })), {
    recursive: true,
    withFileTypes: true
  })
    .filter((entry) => entry.isFile())
    .map((entry) =>
      relative(FIXTURE_ROOT, join(entry.parentPath, entry.name)).replaceAll('\\', '/')
    )

const registerLiteralFamilyCases = () => {
  // harness/literals LIT-26: LINT-12's one-file command reports for a file
  // what the run over its app reports for it, the literal family included.
  // A fixture file on disk sits under __fixtures__/, which the family leaves
  // to its tests, so the file is planted at its path in the fixture app.
  test('a file linted alone reports what the whole run reports for it', async () => {
    const file = inFixture({ path: 'components/Tally/Tally.component.tsx' })
    const text = [
      'export const Tally = ({ count }: { count: number }) => (',
      '  <output color="#ff0000" title="Total">',
      '    {Math.min(count, 99)}',
      '  </output>',
      ')'
    ].join('\n')
    const [alone] = await new ESLint({
      cwd: REPO_ROOT,
      overrideConfig: createConfig({ workspaceRoot: FIXTURE_ROOT }),
      overrideConfigFile: true
    }).lintText(text, { filePath: join(REPO_ROOT, file) })
    const whole = (
      await lintFixtureMessages({ paths: [...fixtureAppFiles(), file], texts: { [file]: text } })
    ).find(({ path }) => path === file)
    // Each rule of the literal family is among them.
    ;['local/no-magic-value', 'local/no-ui-literal', 'local/style-token-values'].forEach((rule) =>
      assert.ok(
        placedFindings(alone).some((found) => found.includes(rule)),
        placedFindings(alone).join('\n')
      )
    )
    assert.deepEqual(placedFindings(whole), placedFindings(alone))
  })

  test('a new app and a new package inherit the literal rules', async () => {
    const app = 'apps/fixture/src/components/Inbox/Inbox.component.tsx'
    const pkg = 'packages/fixture-react/src/components/Swatch.component.tsx'
    const found = await lintFixture({
      paths: [app, pkg],
      texts: {
        [app]: [
          "export const ACCENT = '#ff0000'",
          'export const Inbox = () => <Button variant="primary"><Text>Inbox</Text></Button>'
        ].join('\n'),
        [pkg]: [
          "export const ACCENT = '#ff0000'",
          'export const Swatch = () => <Button variant="primary" />'
        ].join('\n')
      }
    })
    assert.deepEqual(
      [...new Set(familyFindings({ findings: found[app] }))].sort(),
      [`${ERROR} local/no-magic-value`, `${ERROR} local/no-ui-literal`, `${ERROR} local/style-token-values`]
    )
    assert.deepEqual(
      [...new Set(familyFindings({ findings: found[pkg] }))].sort(),
      [`${ERROR} local/no-magic-value`, `${ERROR} local/style-token-values`]
    )
  })

  test('a test file is not judged by the literal rules', async () => {
    const path = 'apps/fixture/src/components/Inbox/__tests__/Inbox.component.test.tsx'
    const found = await lintFixture({
      paths: [path],
      texts: {
        [path]: [
          "test('shows the inbox', () => {",
          "  expect(screen.getByText('Inbox')).toHaveStyle({ color: '#ff0000' })",
          '  expect(fetchItems({ retries: 3 })).toBeDefined()',
          '})'
        ].join('\n')
      }
    })
    assert.deepEqual(familyFindings({ findings: found[path] }), [])
  })
}

// LIT-29: a planted config, so each case turns the placement rule on exactly
// where it says, with its hand-over entry over the same files.
const PLACEMENT = 'local/constant-placement'
const placementEntry = { detector: placedConstantsOf, rule: PLACEMENT }
const plantedLinter = ({ placementFiles }) =>
  new ESLint({
    cwd: REPO_ROOT,
    overrideConfig: [
      {
        files: ['**/*.{ts,tsx}'],
        languageOptions: {
          parser: tseslint.parser,
          parserOptions: { ecmaFeatures: { jsx: true } }
        },
        plugins: { local: localRules },
        rules: { 'local/no-magic-value': 'error' }
      },
      {
        files: placementFiles,
        rules: { [PLACEMENT]: 'error' },
        settings: { literals: { handOver: [placementEntry] } }
      }
    ],
    overrideConfigFile: true
  })

const plantedFindings = async ({ placementFiles, texts }) =>
  Object.fromEntries(
    await Promise.all(
      Object.entries(texts).map(async ([path, text]) => {
        const [result] = await plantedLinter({ placementFiles }).lintText(text, {
          filePath: join(REPO_ROOT, path)
        })
        return [path, result.messages.map(finding).sort()]
      })
    )
  )

const registerHandOverCases = () => {
  test('every literal is reported by one rule only', async () => {
    const path = 'apps/fixture/src/components/ui/Form/Form.component.tsx'
    const [{ messages }] = await lintFixtureMessages({
      paths: [path],
      texts: {
        [path]: [
          'const RETRY = 3',
          "const BRAND = '#fff'",
          "const SUBMIT_LABEL = 'Save'",
          '',
          'interface IFormProps {',
          "  tone: 'quiet'",
          '}',
          '',
          'export const Form = ({ tone }: IFormProps) => (',
          '  <form data-retry={RETRY} data-tone={tone} style={{ color: BRAND }}>',
          '    <button type="submit">{SUBMIT_LABEL}</button>',
          '    <Field variant="primary" />',
          '  </form>',
          ')',
          ''
        ].join('\n')
      }
    })
    // One report per literal or declaration, by the owner LIT-20's table names.
    const owners = messages
      .filter(({ ruleId }) => [...FAMILY, PLACEMENT, 'local/type-placement'].includes(ruleId))
      .map(({ line, ruleId }) => `${line} ${ruleId}`)
      .sort()
    assert.deepEqual(owners, [
      `1 ${PLACEMENT}`,
      '12 local/no-magic-value',
      '2 local/style-token-values',
      '3 local/no-ui-literal',
      '5 local/type-placement'
    ])
  })

  test("an app's number is the family's, and the root tooling waits for its own change", async () => {
    const app = 'apps/fixture/src/helpers/poll.helper.ts'
    const script = 'scripts/sample.mjs'
    const [appRun, scriptRun] = await lintFixtureMessages({
      paths: [app, script],
      texts: {
        [app]: 'export const poll = ({ run }) => setTimeout(run, 800)\n',
        [script]: 'export const poll = ({ run }) => setTimeout(run, 800)\n'
      }
    })
    const numberRules = ({ messages }) =>
      messages
        .map(({ ruleId }) => ruleId)
        .filter((ruleId) => /magic/u.test(ruleId ?? ''))
    assert.deepEqual(numberRules(appRun), ['local/no-magic-value'])
    assert.deepEqual(numberRules(scriptRun), [])
  })

  test('hands a declaration over only where its placement rule is on', async () => {
    const screen = 'apps/fixture/src/screens/Feed/Feed.screen.tsx'
    const helper = 'apps/fixture/src/helpers/prefix.helper.ts'
    const found = await plantedFindings({
      placementFiles: ['apps/fixture/src/screens/**'],
      texts: {
        [helper]: "const PREFIX = 'ph_'\nexport const prefixed = ({ id }) => PREFIX + id\n",
        [screen]: "const PREFIX = 'ph_'\nexport const Feed = ({ id }) => <p id={PREFIX + id} />\n"
      }
    })
    assert.deepEqual(found, {
      [helper]: [`${ERROR} local/no-magic-value`],
      [screen]: [`${ERROR} ${PLACEMENT}`]
    })
  })

  test('a declaration the placement detector exempts falls through to the family', async () => {
    const route = 'apps/fixture/src/app/items/page.tsx'
    const helper = 'apps/fixture/src/helpers/value.helper.ts'
    const found = await plantedFindings({
      placementFiles: ['apps/fixture/src/**'],
      texts: {
        [helper]: "const x = fn({ value: 'a' })\nexport const valueOf = () => x\n",
        [route]: "export const metadata = { title: 'Items' }\n"
      }
    })
    assert.deepEqual(found, {
      [helper]: [`${ERROR} local/no-magic-value`],
      [route]: [`${ERROR} local/no-magic-value`]
    })
  })

  test('every block that turns an owner rule on carries its hand-over entry', () => {
    const planted = [
      { files: ['src/screens/**'], name: 'screens', rules: { [PLACEMENT]: 'error' }, settings: { literals: { handOver: [placementEntry] } } },
      { files: ['src/helpers/**'], name: 'helpers', rules: { [PLACEMENT]: 'error' } }
    ]
    assert.deepEqual(handOverGaps({ config: planted }), [`helpers: ${PLACEMENT}`])
    assert.deepEqual(handOverGaps({ config: createConfig({ workspaceRoot: REPO_ROOT }) }), [])
  })
}

export const registerEslintConfigCases = () => {
  registerDetectionCases()
  registerFixtureCases()
  registerLiteralFamilyCases()
  registerHandOverCases()
  registerTokensCase()
  registerNamingCases()
  registerGateWalkCase()
}
