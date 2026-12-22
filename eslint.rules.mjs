// @ts-check

import { placementHandOver } from './eslint-local-rules/hand-over.detect.mjs'
import localRules from './eslint-local-rules/index.mjs'
import {
  HARDENING_OVERRIDE,
  SEAM_EXTENSIONS
} from './eslint-local-rules/rule-sets.constant.mjs'
export {
  ANALYTICS_PROPERTY_OVERRIDE,
  BASE_RULES,
  CONSTANT_FILE_OVERRIDE,
  DATA_ACCESS_OVERRIDES,
  DEPENDENCY_SEAM_OVERRIDE,
  DTS_FILE_OVERRIDE,
  FILENAME_RULES,
  HARDENING_FILES,
  HARDENING_OVERRIDE,
  HARDENING_RULES,
  HOOK_FILE_OVERRIDE,
  LITERAL_FAMILY_OVERRIDES,
  LOGIC_IN_HOOK_OVERRIDE,
  NO_DYNAMIC_INNER_HTML_OVERRIDE,
  PURE_DOMAIN_ADAPTER_OVERRIDE,
  REACT_RULES,
  RSC_ASYNC_SCREEN_OVERRIDE,
  STYLE_FILE_OVERRIDE,
  STYLE_PILLAR_OVERRIDE,
  TESTING_LIBRARY_ALLOWED_OVERRIDE,
  TEST_FILE_OVERRIDE,
  TEST_INFRA_OVERRIDE,
  TOKENS_SOURCE_OVERRIDE,
  TW4_NAMED_WIDTH_OVERRIDE,
  UI_FOLDER_CASING_RULES
} from './eslint-local-rules/rule-sets.constant.mjs'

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
// strings, tests, generated declarations, config files). Every fixed rule set
// and override lives in ./eslint-local-rules/rule-sets.constant.mjs, under
// the folder the write guard watches; this module re-exports them and builds
// the overrides that read a workspace root.

// The hardening rules, with the hand-over entries of the two placement rules
// they turn on (harness/literals LIT-29): over the same files, each naming the
// detector its rule exports.
export const hardeningOverride = () => ({
  ...HARDENING_OVERRIDE,
  settings: { literals: { handOver: placementHandOver() } }
})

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

