// @ts-check
import vitestPlugin from 'eslint-plugin-vitest'

import localRules from './eslint-local-rules/index.mjs'

//
// Shared ESLint rule sets for the whole monorepo.
//
// eslint.config.mjs applies BASE_RULES to every app and package by pattern,
// and REACT_RULES to every app that declares react (code-standards §24), all
// from this single module, so NO workspace can escape the binding
// fractal-architecture guardrails described in docs/code-standards.md.
//
// Rule groups:
//   BASE_RULES        — arrow-only, I-prefix naming, alias-only imports,
//                       import/key/prop sorting, prettier, max-lines,
//                       no-magic-numbers (error).
//   REACT_RULES       — jsx-a11y + react + react-hooks for React apps + tokens.
//   FILENAME_RULES    — check-file suffix contract (.component/.screen/...).
//   LOGIC_IN_HOOK_*   — bans useEffect/useMemo/useCallback outside *.hook.ts.
//   NO_JSX_LITERAL_*  — discourages magic literals in component/screen JSX.
//
// The override config objects (CONSTANT_FILE_OVERRIDE, STYLE_FILE_OVERRIDE,
// TEST_FILE_OVERRIDE, DTS_FILE_OVERRIDE, CONFIG_FILE_OVERRIDE) relax the
// strict literal rules where they are impractical (constants, Tailwind class
// strings, tests, generated declarations, config files).

// ---------------------------------------------------------------------------
// Magic-number allowlist — keep this minimal on purpose.
// 0/1/2 cover the overwhelming majority of legitimate inline numbers
// (lengths, indexes, first/second element); -1 covers "not found" / last.
// Everything else must live in a *.constant.ts file or an enum.
// ---------------------------------------------------------------------------
const MAGIC_NUMBER_ALLOWLIST = [-1, 0, 1, 2]

// ---------------------------------------------------------------------------
// no-restricted-syntax selectors — arrow-only enforcement (code-standards
// Rule 1). Banning FunctionDeclaration + named FunctionExpression forces
// every reusable function to be an arrow assigned to const. Object/class
// method shorthand stays legal (it is not a named FunctionExpression).
// ---------------------------------------------------------------------------
const ARROW_ONLY_SELECTORS = [
  {
    message:
      'Use an arrow function assigned to const (code-standards Rule 1).',
    selector: 'FunctionDeclaration'
  },
  {
    message:
      'Use an arrow function assigned to const (code-standards Rule 1).',
    selector: 'FunctionExpression[id!=null]'
  }
]

// ---------------------------------------------------------------------------
// Test-query hygiene (code-standards Rule 9: "No data-testid, no getByTestId").
// Bans the `data-testid` JSX attribute in source and the *ByTestId query
// family in tests. Semantic queries (getByRole/getByText/getByLabelText) only.
// Shared by BASE_RULES and every override that redefines no-restricted-syntax
// (no-restricted-syntax is NOT additive across flat-config blocks — the last
// block that sets it fully replaces earlier selector lists, so it must be
// re-spread everywhere the rule is redeclared).
// ---------------------------------------------------------------------------
const NO_TESTID_SELECTORS = [
  {
    message:
      'No data-testid — use a semantic query (getByRole/getByText/getByLabelText) instead (code-standards Rule 9).',
    selector: "JSXAttribute[name.name='data-testid']"
  },
  {
    message:
      'No *ByTestId queries — use a semantic query (getByRole/getByText/getByLabelText) instead (code-standards Rule 9).',
    selector:
      'CallExpression[callee.property.name=/^(get|query|find|getAll|queryAll|findAll)ByTestId$/]'
  },
  {
    message:
      'No *ByTestId queries — use a semantic query (getByRole/getByText/getByLabelText) instead (code-standards Rule 9).',
    selector:
      'CallExpression[callee.name=/^(get|query|find|getAll|queryAll|findAll)ByTestId$/]'
  }
]

// ---------------------------------------------------------------------------
// fetch-in-views ban (code-standards Rule 6: "Never call fetch directly in
// components or hooks — always through a service function"). Applied to
// *.screen.tsx / *.component.tsx / *.provider.tsx / *.hook.ts via
// NO_FETCH_IN_VIEW_OVERRIDE.
// Covers both bare `fetch(...)` and member `*.fetch(...)` (e.g. window.fetch).
// ---------------------------------------------------------------------------
const NO_FETCH_SELECTORS = [
  {
    message:
      'No fetch() in screens/components/hooks — call a *.service.ts function instead (code-standards Rule 6).',
    selector: "CallExpression[callee.name='fetch']"
  },
  {
    message:
      'No fetch() in screens/components/hooks — call a *.service.ts function instead (code-standards Rule 6).',
    selector:
      "CallExpression[callee.type='MemberExpression'][callee.property.name='fetch']"
  }
]

// ---------------------------------------------------------------------------
// Base rules — shared by EVERY workspace (apps + packages).
// ---------------------------------------------------------------------------
export const BASE_RULES = {
  '@typescript-eslint/comma-dangle': 'off',
  // Ban the `any` escape hatch (code-standards: typed everything). This is the
  // syntactic guard and needs no type-aware parser; the related
  // no-unsafe-* family requires a full TypeScript program (parserOptions.project
  // / projectService), which this flat config intentionally does NOT wire — so
  // those rules are NOT enabled here to avoid the parser throwing at lint time.
  '@typescript-eslint/no-explicit-any': 'error',
  // I-prefix on interfaces, {Name}Type suffix on type aliases, {Name}Enum
  // suffix on enums (code-standards Rule 4).
  '@typescript-eslint/naming-convention': [
    'error',
    {
      format: ['PascalCase'],
      prefix: ['I'],
      selector: 'interface'
    },
    {
      format: ['PascalCase'],
      selector: 'typeAlias',
      suffix: ['Type']
    },
    {
      format: ['PascalCase'],
      selector: 'enum',
      suffix: ['Enum']
    },
    // Enum members are UPPER_SNAKE_CASE, like every ALL_CAPS constant
    // (code-standards §4): `ErrorStateCodeEnum.NOT_FOUND`.
    {
      format: ['UPPER_CASE'],
      selector: 'enumMember'
    }
  ],
  '@typescript-eslint/no-empty-object-type': [
    'error',
    { allowInterfaces: 'with-single-extends' }
  ],

  'arrow-body-style': 'off',

  'comma-dangle': 'off',

  // arrow-only functions (no `function` keyword).
  'func-style': ['error', 'expression', { allowArrowFunctions: true }],

  // Comments state what the code does (code-standards §1.2). ERROR: measured
  // at 0 violations across this repo when the rule landed, and the phrase set
  // is the narrow enforceable one, not the broad review tell.
  'local/no-justifying-comment': 'error',

  // English-everywhere: identifiers must be ASCII. WARN (medium confidence —
  // some legitimate edge cases, e.g. interop, may exist).
  'local/no-non-ascii-identifier': 'warn',

  // Single-object params (code-standards Rule 5). WARN, not error: the static
  // allow-list (event handlers / array callbacks / documented 3p callbacks)
  // cannot perfectly distinguish every legitimate positional signature (e.g.
  // a recursive walk that threads its own state), and the gate must never go
  // red. Surfaced as guidance, escalate per-project if desired.
  'local/single-object-params': 'warn',

  // import sorting — simple-import-sort owns order; turn off the built-in.
  'import/extensions': 'off',
  'import/order': 'off',
  'import/prefer-default-export': 'off',

  // size cap (code-standards: max 500 lines).
  'max-lines': [
    'error',
    { max: 500, skipBlankLines: true, skipComments: true }
  ],

  // magic values — ERROR, with a minimal allowlist. detectObjects:false keeps
  // object-literal values (incl. RN inline style objects) out of scope;
  // move standalone magic numbers into *.constant.ts or an enum.
  'no-magic-numbers': [
    'error',
    {
      detectObjects: false,
      enforceConst: true,
      ignoreArrayIndexes: true,
      ignoreEnums: true,
      ignoreReadonlyClassProperties: true,
      ignoreTypeIndexes: true,
      ignore: MAGIC_NUMBER_ALLOWLIST
    }
  ],

  // The render seam: @testing-library/react flows through the local
  // test.helper re-export, so render config and providers stay in one place
  // (re-enabled for the helper and *.test.* files by the override below).
  // Which file may import which package is local/dependency-seam's
  // (DEPENDENCY_SEAM_OVERRIDE, code-standards §23).
  'no-restricted-imports': [
    'error',
    {
      paths: [
        {
          message:
            'Import render/screen/etc. from the local test.helper (single render seam), not @testing-library/react directly.',
          name: '@testing-library/react'
        }
      ]
    }
  ],

  // alias-only imports (ban relative `../` paths).
  'no-relative-import-paths/no-relative-import-paths': [
    'error',
    { allowSameFolder: false, prefix: '@', rootDir: 'src' }
  ],

  // arrow-only enforcement + test-query hygiene (no data-testid / *ByTestId).
  'no-restricted-syntax': [
    'error',
    ...ARROW_ONLY_SELECTORS,
    ...NO_TESTID_SELECTORS
  ],

  'no-trailing-spaces': ['error', { skipBlankLines: true }],

  'prefer-arrow-callback': 'off',
  'prettier/prettier': 'error',

  semi: 'off',
  'simple-import-sort/exports': 'error',
  'simple-import-sort/imports': 'error',

  // key / prop sorting.
  'sort-destructure-keys/sort-destructure-keys': 'error',
  'sort-keys': ['error', 'asc', { caseSensitive: true, natural: true }],
  'sort-keys-fix/sort-keys-fix': [
    'error',
    'asc',
    { caseSensitive: true, natural: true }
  ],
  'perfectionist/sort-enums': 'error',
  'perfectionist/sort-interfaces': 'error'
}

// ---------------------------------------------------------------------------
// React rules — applied to every app that declares react, and packages/tokens.
// Includes the React Compiler rule set from react-hooks recommended-latest
// (eslint-plugin-react-hooks 7.1.1). The two core rules are pinned after the
// spread so they cannot be silently downgraded by a future update.
// ---------------------------------------------------------------------------
export const REACT_RULES = {
  'jsx-a11y/anchor-ambiguous-text': 'error',
  // Every interactive control must expose an accessible label (code-standards:
  // aria-label on icon-only elements). Promoted from warn to a hard error.
  'jsx-a11y/control-has-associated-label': 'error',
  'jsx-a11y/heading-has-content': 'warn',
  'jsx-a11y/scope': 'warn',
  'react-hooks/config': 'error',
  'react-hooks/error-boundaries': 'error',
  'react-hooks/exhaustive-deps': 'warn',
  'react-hooks/gating': 'error',
  'react-hooks/globals': 'error',
  'react-hooks/immutability': 'error',
  'react-hooks/incompatible-library': 'warn',
  'react-hooks/preserve-manual-memoization': 'error',
  'react-hooks/purity': 'error',
  'react-hooks/refs': 'error',
  'react-hooks/rules-of-hooks': 'error',
  'react-hooks/set-state-in-effect': 'error',
  'react-hooks/set-state-in-render': 'error',
  'react-hooks/static-components': 'error',
  'react-hooks/unsupported-syntax': 'warn',
  'react-hooks/use-memo': 'error',
  'react-hooks/void-use-memo': 'error',
  'react/function-component-definition': 'off',
  // Ban leaked renders: `{count && <X/>}` renders a literal 0 when count is 0.
  // Default strategies (ternary + coerce) permit boolean `&&` and ternaries but
  // flag number/string left operands that can leak into the DOM (code-standards
  // Rule 17). Use `count > 0 && <X/>` or `!!value && <X/>` instead.
  'react/jsx-no-leaked-render': [
    'error',
    { validStrategies: ['ternary', 'coerce'] }
  ],
  'react/jsx-props-no-spreading': 'error',
  'react/jsx-sort-props': 'error',
  'react/no-multi-comp': ['error', { ignoreStateless: false }],
  'react/react-in-jsx-scope': 'off'
}

// ---------------------------------------------------------------------------
// Filename suffix contract — check-file plugin.
// Every source file under src/ must end with a recognised fractal suffix
// (or be a barrel `index.ts`). The match glob is cwd-independent: `eslint .`
// runs from each workspace root (path seen as `src/...`) while the root
// `eslint . --fix` sees `apps/<app>/src/...` — `**/src/**` covers both.
// ---------------------------------------------------------------------------
const FILENAME_MATCH_GLOB = '**/src/**/!(index).{ts,tsx}'

// check-file strips the file extension before matching (ignoreMiddleExtensions
// is false, so only the final extension is removed), so the suffix glob is
// matched against e.g. `useItems.hook` / `X.screen` — NO trailing `.{ts,tsx}`.
const FILENAME_SUFFIX_GLOB =
  '*.{component,screen,provider,style,hook,service,adapter,type,store,constant,helper,config,schema,spec,test}'

const FILENAME_NAMING_MESSAGE =
  'Source files must use a fractal suffix: .component.tsx / .screen.tsx / ' +
  '.provider.tsx / ' +
  '.style.ts / .hook.ts / .service.ts / .adapter.ts / .type.ts / ' +
  '.store.ts / .constant.ts / .helper.ts / .config.ts / .schema.ts / ' +
  '.test.{ts,tsx} — or be an index.ts barrel (code-standards Rule 4).'

/**
 * The check-file filename suffix rule. Applied to every app and package by
 * the shared block of eslint.config.mjs, which scopes `files:`.
 */
export const FILENAME_RULES = {
  'check-file/filename-naming-convention': [
    'error',
    { [FILENAME_MATCH_GLOB]: FILENAME_SUFFIX_GLOB },
    {
      errorMessage: FILENAME_NAMING_MESSAGE,
      ignoreMiddleExtensions: false
    }
  ]
}

// PascalCase on the block folders inside an app's components/ui, templates
// and providers (shadcn keeps ui/ itself lowercase by convention, and the
// layer folders follow it; this matches their CONTENTS only). A
// block's __tests__/ folder keeps its own name. check-file matches the glob
// anywhere in the folder path (`contains`) and checks every part a wildcard
// captures, so the glob starts at src/ and names no app: the app folder would
// be a captured part, and lowercase.
export const UI_FOLDER_CASING_RULES = {
  'check-file/folder-naming-convention': [
    'error',
    {
      'src/components/ui/**/!(__tests__)/': 'PASCAL_CASE',
      'src/providers/**/!(__tests__)/': 'PASCAL_CASE',
      'src/templates/**/!(__tests__)/': 'PASCAL_CASE'
    }
  ]
}

// ---------------------------------------------------------------------------
// Logic-in-hook enforcement — bans React hooks that hold derived state /
// side effects (useEffect/useMemo/useCallback/useRef) inside *.screen.tsx and
// *.component.tsx. Those belong in *.hook.ts so components stay render-only.
// Applied via LOGIC_IN_HOOK_OVERRIDE below.
//
// useRef is included because an imperative ref handle in a view is behaviour
// (focus management, scroll control, mutable bookkeeping) — exactly the kind of
// logic a use{Name}.hook.ts owns. The count-based useState check and the
// handler-complexity / captured-derivation checks live in the custom
// `local/logic-in-view` rule (no-restricted-syntax selectors cannot count
// occurrences or measure a function body), wired alongside these selectors.
// ---------------------------------------------------------------------------
const FORBIDDEN_HOOK_CALLEES = [
  'useEffect',
  'useMemo',
  'useCallback',
  'useRef'
]

const LOGIC_IN_HOOK_SELECTORS = FORBIDDEN_HOOK_CALLEES.map((hook) => ({
  message: `Move ${hook} into a *.hook.ts file — screens/components must stay render-only (code-standards: logic-in-hook).`,
  selector: `CallExpression[callee.name='${hook}']`
}))

// ---------------------------------------------------------------------------
// Async-in-view ban (client screens/components). Data fetching + async
// orchestration belong in a hook (client) calling a *.service.ts. NO_FETCH
// already bans bare fetch(); this extends the ban to client async arrows used
// as component bodies / event handlers and to raw promise `.then(...)` chains.
//
// IMPORTANT: RSC async server components (the *.screen.tsx of a Next.js app
// that are `async () => { await getX() }`) are a legitimate framework pattern
// and are NOT statically distinguishable from a client component by file
// suffix alone. They are re-allowed via RSC_ASYNC_SCREEN_OVERRIDE (the screens
// of every app that declares next), which re-spreads the component/screen
// selector set MINUS these async selectors.
// ---------------------------------------------------------------------------
const NO_ASYNC_VIEW_SELECTORS = [
  {
    message:
      'No async component/handler in a client screen/component — move async data orchestration into a *.hook.ts that calls a *.service.ts (code-standards: logic-in-hook). RSC async server components are exempt in the screens of every Next.js app.',
    selector: 'VariableDeclarator > ArrowFunctionExpression[async=true]'
  },
  {
    message:
      'No raw promise .then() in a client screen/component — orchestrate async work in a *.hook.ts via a *.service.ts (code-standards: logic-in-hook).',
    selector:
      "CallExpression[callee.type='MemberExpression'][callee.property.name='then']"
  }
]

// ---------------------------------------------------------------------------
// JSX literal enforcement — discourages bare numeric/string literals used as
// logic in component/screen JSX expression containers. Pragmatic scope: only
// flags literals inside JSXExpressionContainer (e.g. {3}, {'magic'}), not
// static text children or HTML/RN attributes (which are design, not logic).
// ---------------------------------------------------------------------------
const JSX_LITERAL_SELECTORS = [
  {
    message:
      'No magic number in JSX logic — extract to a *.constant.ts value (code-standards Rule 8).',
    selector:
      'JSXExpressionContainer > Literal[value=/^[0-9]+$/]:not([raw=/^["\']/])'
  }
]

// ---------------------------------------------------------------------------
// Tailwind 4 named-width utility collision guard.
// In Tailwind 4, width/height/size utilities with named sizes (xs, sm, md,
// lg, xl, 2xl, 3xl) resolve to --spacing token px values instead of the TW3
// fixed-width scale. Shared selectors used in both LOGIC_IN_HOOK_OVERRIDE
// (component/screen files) and TW4_NAMED_WIDTH_OVERRIDE (all tsx/style files).
// ---------------------------------------------------------------------------
const TW4_WIDTH_MESSAGE =
  'In Tailwind 4, w/h/size utilities with named sizes (xs, sm, md, lg, xl) resolve to --spacing token px values, not TW3 widths. Use an arbitrary value like max-w-[28rem] instead.'

const TW4_WIDTH_SELECTORS = [
  {
    message: TW4_WIDTH_MESSAGE,
    selector:
      'Literal[value=/\\b(max-w|min-w|w|h|max-h|min-h|size)-(xs|sm|md|lg|xl|2xl|3xl)\\b/]'
  },
  {
    message: TW4_WIDTH_MESSAGE,
    selector:
      'TemplateLiteral > TemplateElement[value.cooked=/\\b(max-w|min-w|w|h|max-h|min-h|size)-(xs|sm|md|lg|xl|2xl|3xl)\\b/]'
  }
]

// ---------------------------------------------------------------------------
// Override config objects — reused across workspaces in eslint.config.mjs.
// ---------------------------------------------------------------------------

// UI primitive components intentionally forward all HTML attributes via spread.
export const UI_COMPONENT_OVERRIDE = {
  files: ['**/components/ui/**/*.{ts,tsx}'],
  rules: { 'react/jsx-props-no-spreading': 'off' }
}

// The test render seam: the local test.helper re-exports @testing-library/react,
// and test files import it directly (the established template pattern). Both
// drop the testing-library restriction, the only one no-restricted-imports
// still carries; which vendor a test may reach is local/dependency-seam's: a
// test inherits the seam of the unit it tests (DEPENDENCY_SEAM_OVERRIDE).
export const TESTING_LIBRARY_ALLOWED_OVERRIDE = {
  files: [
    '**/test/test.helper.ts',
    '**/*.test.ts',
    '**/*.test.tsx',
    '**/*.spec.ts',
    '**/*.spec.tsx'
  ],
  rules: {
    'no-restricted-imports': 'off'
  }
}

// Logic-in-hook: applied to screens + components only. Also bans fetch() here
// (Rule 6) and re-spreads the test-id ban (no-restricted-syntax is replace-not-
// merge across blocks, so every selector group must be repeated).
//
// The count-based / structural checks that selectors cannot express live in the
// custom `local/logic-in-view` (ERROR: 2+ useState, branching handlers, captured
// derivations) and `local/single-use-state` (WARN: a single useState may be a
// trivial toggle or business state — guidance only) rules.
const LOGIC_IN_HOOK_SELECTOR_SET = [
  ...ARROW_ONLY_SELECTORS,
  ...NO_TESTID_SELECTORS,
  ...NO_FETCH_SELECTORS,
  ...NO_ASYNC_VIEW_SELECTORS,
  ...LOGIC_IN_HOOK_SELECTORS,
  ...JSX_LITERAL_SELECTORS,
  ...TW4_WIDTH_SELECTORS
]

export const LOGIC_IN_HOOK_OVERRIDE = {
  files: ['**/*.screen.tsx', '**/*.component.tsx', '**/*.provider.tsx'],
  rules: {
    // 2+ useState / branching handlers / captured .map/.filter/.sort/.reduce
    // derivations are logic, not render — ERROR.
    'local/logic-in-view': 'error',
    // Inline Tailwind className literals belong in *.style.ts. WARN, not error:
    // the template's own example components carry pragmatic one-off utility
    // classes (sr-only, flex-none, animate-spin), so this is guidance rather
    // than a hard gate — the validation gate must never go red.
    'local/no-inline-tailwind-classname': 'warn',
    // A single useState may be a trivial toggle (allowed) or business state
    // (belongs in a hook). Not statically distinguishable → WARN guidance.
    'local/single-use-state': 'warn',
    'no-restricted-syntax': ['error', ...LOGIC_IN_HOOK_SELECTOR_SET]
  }
}

// RSC async server components: a Next.js app's *.screen.tsx may be `async ()
// => { await getX() }` (an App Router data-loading pattern). This is NOT
// distinguishable from a client async component by suffix, so those screens
// re-declare the component/screen selector set WITHOUT the async-view ban.
// Everything else (fetch ban, useRef/useEffect ban, derivation/handler rules)
// still applies — a NAKED service call belongs behind a loader/use-case, which
// the screen still composes, so the structural rules keep guarding it.
//
// Its `files` are relative to an app's folder: eslint.config.mjs roots them
// at every app that declares next, AFTER LOGIC_IN_HOOK_OVERRIDE, so the
// relaxed selector set wins by later-wins for those screens only.
export const RSC_ASYNC_SCREEN_OVERRIDE = {
  files: ['**/*.screen.tsx'],
  rules: {
    'no-restricted-syntax': [
      'error',
      ...ARROW_ONLY_SELECTORS,
      ...NO_TESTID_SELECTORS,
      ...NO_FETCH_SELECTORS,
      ...LOGIC_IN_HOOK_SELECTORS,
      ...JSX_LITERAL_SELECTORS,
      ...TW4_WIDTH_SELECTORS
    ]
  }
}

// Hook files: explicitly allow the hooks banned in components/screens, but
// keep the fetch() ban (data fetching belongs in *.service.ts) and the
// test-id ban (re-spread for the same replace-not-merge reason).
export const HOOK_FILE_OVERRIDE = {
  files: ['**/*.hook.ts', '**/*.hook.tsx'],
  rules: {
    'no-restricted-syntax': [
      'error',
      ...ARROW_ONLY_SELECTORS,
      ...NO_TESTID_SELECTORS,
      ...NO_FETCH_SELECTORS
    ]
  }
}

// Constant files: magic numbers ARE the point — relax there.
export const CONSTANT_FILE_OVERRIDE = {
  files: ['**/*.constant.ts', '**/*.constant.tsx'],
  rules: {
    '@typescript-eslint/no-magic-numbers': 'off',
    'no-magic-numbers': 'off'
  }
}

// Style files: Tailwind class strings + RN style numbers are design tokens.
export const STYLE_FILE_OVERRIDE = {
  files: ['**/*.style.ts', '**/*.style.tsx'],
  rules: {
    '@typescript-eslint/no-magic-numbers': 'off',
    'no-magic-numbers': 'off'
  }
}

// Design-token package: tokens.ts is the source of literal design values.
export const TOKENS_SOURCE_OVERRIDE = {
  files: ['packages/tokens/src/**/*.ts'],
  rules: {
    '@typescript-eslint/no-magic-numbers': 'off',
    'no-magic-numbers': 'off'
  }
}

// Test files: literals + relative helper imports are allowed.
export const TEST_FILE_OVERRIDE = {
  files: [
    '**/*.test.ts',
    '**/*.test.tsx',
    '**/*.spec.ts',
    '**/*.spec.tsx'
  ],
  plugins: { vitest: vitestPlugin },
  rules: {
    'no-magic-numbers': 'off',
    'no-relative-import-paths/no-relative-import-paths': 'off',
    'vitest/consistent-test-it': ['error', { fn: 'test' }]
  }
}

// Test infrastructure: setup files, the test helper re-export, MSW server +
// handlers, and mock data fixtures live under src/test/ (or __mocks__/) and do
// NOT carry a fractal suffix — they are harness plumbing, not feature units.
// The tests-per-unit presence check (scripts/verify-tests.mjs) already exempts
// the same paths, so this keeps the two enforcers consistent.
export const TEST_INFRA_OVERRIDE = {
  files: ['**/src/test/**/*.{ts,tsx}', '**/__mocks__/**/*.{ts,tsx}'],
  rules: {
    'check-file/filename-naming-convention': 'off',
    'no-magic-numbers': 'off'
  }
}

export const TW4_NAMED_WIDTH_OVERRIDE = {
  files: ['**/*.tsx', '**/*.style.ts', '**/*.style.tsx'],
  ignores: ['**/*.component.tsx', '**/*.screen.tsx', '**/*.provider.tsx'],
  rules: {
    // Re-spread the test-id ban alongside the TW4 width guard — this block
    // redeclares no-restricted-syntax, which replaces (not merges) the base.
    'no-restricted-syntax': [
      'error',
      ...NO_TESTID_SELECTORS,
      ...TW4_WIDTH_SELECTORS
    ]
  }
}

// Generated + augmentation declaration files. Interface augmentations target
// third-party interface names (e.g. Vitest's Assertion) that cannot carry the
// I-prefix, so the naming-convention and empty-object-type rules are relaxed.
export const DTS_FILE_OVERRIDE = {
  files: ['**/*.d.ts'],
  rules: {
    '@typescript-eslint/naming-convention': 'off',
    '@typescript-eslint/no-empty-object-type': 'off',
    // Interface augmentations must mirror upstream generic signatures (e.g.
    // Assertion<T>) even when the param is unused locally.
    '@typescript-eslint/no-unused-vars': 'off',
    'no-magic-numbers': 'off',
    'no-unused-vars': 'off',
    'sort-keys': 'off',
    'sort-keys-fix/sort-keys-fix': 'off'
  }
}

// ---------------------------------------------------------------------------
// Suffix contract (code-standards §3.1) — a view or hook declares no top-level
// type and no top-level SCREAMING_SNAKE const. Scoped to exactly those three
// suffixes: the sibling *.type.ts and *.constant.ts are where those
// declarations are supposed to live, so the rule must never look at them.
//
// It lands at `error` because the 133 pre-existing declarations were moved to
// their siblings first, so it enters with no exemption file.
// ---------------------------------------------------------------------------
export const SUFFIX_CONTRACT_OVERRIDE = {
  files: [
    '**/*.component.tsx',
    '**/*.screen.tsx',
    '**/*.provider.tsx',
    '**/*.hook.ts'
  ],
  rules: { 'local/suffix-contract': 'error' }
}

// ---------------------------------------------------------------------------
// Pure domain adapter (code-standards Rule 6) — scoped to the domain adapters
// under src/services. The transport adapters under src/lib (a backend client,
// an edge adapter) are a different artifact and legitimately async, so they
// stay out of this glob.
// ---------------------------------------------------------------------------
export const PURE_DOMAIN_ADAPTER_OVERRIDE = {
  files: ['**/src/services/**/*.adapter.ts'],
  rules: { 'local/pure-domain-adapter': 'error' }
}

// ---------------------------------------------------------------------------
// The styling pillar (AGENTS.md § Styling lives in the components;
// code-standards §22). Wired over every source file of every app under
// apps/, by pattern: the two rules read their scope from the file's path in
// eslint-local-rules/style-positioning.detect.mjs, the definition the
// allowlist freshness gate also reads, so the lint and the gate cannot judge
// a different set of files. local/ui-kit-boundary keeps every UI kit import
// inside components/ui, the layer a kit swap rewrites.
// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
// The dependency seam (code-standards §23; decisions 51, 52 and 58). Every
// package is registered in .agents/contracts/dependencies.json and imported
// only inside its seam; an unregistered one fails, closed. Wired by pattern
// over every app and every package, with the plugin registered here too, so
// an app added under apps/ is judged with no change to eslint.config.mjs
// (the fixture apps of eslint-local-rules/__fixtures__/ prove it). It replaces the
// @supabase/@stripe/@sentry patterns no-restricted-imports used to carry:
// that rule is replace-not-merge across blocks, so a pattern had to be
// repeated in every override that touched it. The files ESLint ignores (the
// *.config.js and *.cjs configs) are judged by verify:dependency-seams.
// ---------------------------------------------------------------------------
const SEAM_EXTENSIONS = '{js,jsx,mjs,cjs,ts,tsx,mts,cts}'

export const DEPENDENCY_SEAM_OVERRIDE = {
  files: [
    `apps/*/**/*.${SEAM_EXTENSIONS}`,
    `packages/*/**/*.${SEAM_EXTENSIONS}`
  ],
  plugins: { local: localRules },
  rules: { 'local/dependency-seam': 'error' }
}

// ---------------------------------------------------------------------------
// The hardening rules of harness/lint-rules (LINT-01), at error on every
// JavaScript and TypeScript file of every app and package and of the root
// tooling, by pattern, so an app or package added later is judged with no
// change here. `pnpm lint:tooling` lints the root tooling, which no
// workspace's lint reaches. Each rule joins HARDENING_RULES only once the tree
// passes it (openspec/changes/2026-12-05-lint-hardening/tasks.md).
// ---------------------------------------------------------------------------
export const HARDENING_FILES = [
  `apps/*/**/*.${SEAM_EXTENSIONS}`,
  `packages/*/**/*.${SEAM_EXTENSIONS}`,
  `scripts/**/*.${SEAM_EXTENSIONS}`,
  'eslint-local-rules/**/*.mjs',
  '.claude/**/*.mjs',
  '*.mjs'
]

export const HARDENING_RULES = {
  // local/no-inline-directive owns TypeScript directives too.
  '@typescript-eslint/ban-ts-comment': 'off',
  'local/no-inline-directive': 'error'
}

export const HARDENING_OVERRIDE = {
  files: HARDENING_FILES,
  plugins: { local: localRules },
  rules: HARDENING_RULES
}

// ---------------------------------------------------------------------------
// The data access layers (code-standards §6, §14 and §19; change
// 2026-12-03-data-access-layered-queries), each at error with no allowlist:
// a service is one runner call that names its error; a hook or a view hands
// a service adapter only to a lib/query wrapper's adapter option; no empty
// string stands in for an id not known yet; and a lib seam's public type
// imports no vendor. The tests of each scope stay out: a test builds the
// failures and calls the adapters it proves. local/seam-type-vendor-free
// reads its own scope from the file's path, as local/dependency-seam does.
// ---------------------------------------------------------------------------
const APP_TESTS = ['apps/*/src/**/__tests__/**', 'apps/*/src/test/**']

export const DATA_ACCESS_OVERRIDES = [
  {
    files: ['apps/*/src/**/*.service.ts'],
    ignores: APP_TESTS,
    plugins: { local: localRules },
    rules: { 'local/service-calls-runner': 'error' }
  },
  {
    files: [
      'apps/*/src/**/*.hook.ts',
      'apps/*/src/**/*.component.tsx',
      'apps/*/src/**/*.provider.tsx',
      'apps/*/src/**/*.screen.tsx'
    ],
    ignores: APP_TESTS,
    plugins: { local: localRules },
    rules: { 'local/adapter-only-in-wrapper': 'error' }
  },
  {
    files: ['apps/*/src/**/*.{ts,tsx}'],
    ignores: APP_TESTS,
    plugins: { local: localRules },
    rules: { 'local/no-empty-id-fallback': 'error' }
  },
  {
    files: ['apps/*/src/lib/**/*.type.ts'],
    plugins: { local: localRules },
    rules: { 'local/seam-type-vendor-free': 'error' }
  }
]

// ---------------------------------------------------------------------------
// The names a wrapper owns (code-standards §22 and §23; decision 58). A
// react-native primitive a components/ui block is named after passes only
// under that block's folder, an expo-router hook or its router object only
// under the app's src/lib/routing/. Wired by pattern over every app and
// package, like the dependency seam; the rule reads each app's ui blocks
// under `workspaceRoot`, the root the config is built for, so an app added
// under apps/ (or a fixture app) is judged by its own blocks.
// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
// The product analytics properties over the source of every app: the literal
// keys of a track call's properties carry no personal data or raw amount, are
// snake_case and never an origin key (docs/analytics.md § Enforcement). Tests
// are left out: they send refused keys to prove the adapter drops them.
// ---------------------------------------------------------------------------
export const ANALYTICS_PROPERTY_OVERRIDE = {
  files: ['apps/*/src/**/*.{ts,tsx}'],
  ignores: ['apps/*/src/**/__tests__/**', 'apps/*/src/**/*.test.{ts,tsx}'],
  plugins: { local: localRules },
  rules: {
    'local/analytics-property-shape': 'error',
    'local/no-analytics-pii-property': 'error'
  }
}

// ---------------------------------------------------------------------------
// Markup from data (code-standards §21): the __html of dangerouslySetInnerHTML
// is built only from literals and constants, never from a prop, state, a
// request or a call. Wired by pattern over every app and package, tests
// included, like the dependency seam, so a new app or a React package is
// judged with no change here; it holds no exception list.
// ---------------------------------------------------------------------------
export const NO_DYNAMIC_INNER_HTML_OVERRIDE = {
  files: [
    `apps/*/**/*.${SEAM_EXTENSIONS}`,
    `packages/*/**/*.${SEAM_EXTENSIONS}`
  ],
  plugins: { local: localRules },
  rules: { 'local/no-dynamic-inner-html': 'error' }
}

export const wrappedImportOverride = ({ workspaceRoot }) => ({
  files: [
    `apps/*/**/*.${SEAM_EXTENSIONS}`,
    `packages/*/**/*.${SEAM_EXTENSIONS}`
  ],
  plugins: { local: localRules },
  rules: { 'local/wrapped-import': ['error', { workspaceRoot }] }
})

// ---------------------------------------------------------------------------
// The two layers of a screen (decision 0004): a screen renders a template and
// imports no other block, a template imports only ui blocks, its own files
// and the layout; and a data state travels as one state that is always drawn.
// Wired by pattern over every app; the template rules read whether an app has
// src/templates/, the templates layer's folder, under `workspaceRoot`, so an
// app with no templates is not judged, and the data-state rule reads the
// props types of the app and of @app/ui-contracts there.
// ---------------------------------------------------------------------------
export const screenTemplatesOverride = ({ workspaceRoot }) => ({
  files: ['apps/*/src/**/*.{ts,tsx}'],
  plugins: { local: localRules },
  rules: {
    'local/data-state-contract': ['error', { workspaceRoot }],
    'local/screen-imports-templates': ['error', { workspaceRoot }],
    'local/template-imports-ui': ['error', { workspaceRoot }]
  }
})

// ---------------------------------------------------------------------------
// The import matrix of the layer contract (ADR 0007): every `@/` import of a
// file under an app's src/ reaches only the layers its layer's row lists.
// Wired by pattern over every app; the rule reads the contract,
// .agents/contracts/architecture.json, under `workspaceRoot`.
// ---------------------------------------------------------------------------
export const layerImportsOverride = ({ workspaceRoot }) => ({
  files: ['apps/*/src/**/*.{ts,tsx}'],
  plugins: { local: localRules },
  rules: { 'local/layer-imports': ['error', { workspaceRoot }] }
})

export const STYLE_PILLAR_OVERRIDE = {
  files: ['apps/*/src/**/*.{ts,tsx}'],
  rules: {
    'local/style-positions-only': 'error',
    'local/style-token-values': 'error',
    'local/ui-kit-boundary': 'error'
  }
}
