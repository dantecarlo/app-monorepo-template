# Design: no-magic-strings

Two decisions: how the rule recognises the contexts it allows, and the shape of the constant a
call site passes in place of a literal. Neither outlives the change as a decision of its own:
the rule's behaviour is the living spec harness/magic-strings, and the constant shape becomes
code-standards §7, so no ADR is written.

## Decision 1 — one syntactic detector, shared by the rule and the report

`eslint-local-rules/magic-string.detect.mjs` exports one pure classifier. It takes a literal
node of the ESTree that typescript-eslint produces, its ancestors, the file's path and the
file's import bindings. It returns either an allowed context or a refused kind with its owner:

- `local/no-magic-string`, registered in `eslint-local-rules/index.mjs`, visits `Literal`
  (strings only), `TemplateLiteral` and `JSXText`, and reports each refused kind.
- `scripts/report-magic-strings.mjs` parses each source with the same parser and counts every
  kind, allowed ones included.

So the report cannot classify a literal one way and the lint another. That is the same split
`style-positioning.detect.mjs` makes between `local/style-positions-only` and
`verify:allowlist-freshness`. The propose-phase `census.mjs` walks the TypeScript AST instead.
T13 re-points it at the detector, and T1 and T13 record any count that moves between the two.

How each allowed context is read, with no type information:

| Context | Read from |
| ------- | --------- |
| Module specifier (MAGIC-02) | The parent node: `ImportDeclaration`, `ExportNamedDeclaration` or `ExportAllDeclaration` source, `ImportExpression`, `TSImportType`, `TSModuleDeclaration`; or the first argument of a call to `require` or to `vi.mock`, `vi.doMock` and `vi.importActual`. |
| Constant, type and style file (MAGIC-03 to MAGIC-05) | The file name's suffix. A type file passes only a literal under a `TS*Type` node. |
| Translation key (MAGIC-06) | ESLint's scope manager resolves `t` to its definition: a destructuring or member of the value a call returns, where the callee is imported from a specifier that starts `@/lib/i18n/`. `local/dependency-seam` keeps the i18n runtimes inside that seam, so no other module can hand out a translator. |
| Directive, `typeof`, route segment export (MAGIC-08) | `ExpressionStatement.directive`; a `BinaryExpression` whose other side is a `UnaryExpression` `typeof`; an exported `const` of the eight segment names, read only in `src/app/**` and `src/middleware.ts` of an app. |
| Accessibility vocabulary (MAGIC-09) | The `JSXAttribute` name: `role` and `accessibilityRole`, and for an `aria-*` name the value type `aria-query` declares for it. `aria-query` becomes a root devDependency at the version `eslint-plugin-jsx-a11y` resolves, registered in `.agents/contracts/dependencies.json`. |
| Intrinsic `type` (MAGIC-10) | A `type` attribute on a `JSXOpeningElement` named `button` or `input`. |
| Empty string (MAGIC-11) | The value `''`. |

The rule takes no option (MAGIC-12): every pass is a syntactic context, written once in the
detector and proven by `eslint-local-rules/magic-string.cases.mjs`. A disable comment has no
effect because the config sets `linterOptions: { noInlineConfig: true }` on the source globs of
every app and package. Today that source holds no `eslint-disable` comment, so the setting
turns off nothing in use.

### Options considered

| Option | For | Against |
| ------ | --- | ------- |
| Typed linting: a literal passes when its contextual type is `TranslationKeyType` or a closed union | Exact for translation keys and for every prop typed by a union | It needs a TypeScript program per lint run (`parserOptions.projectService`) across every app and package. This config deliberately wires none (`eslint.rules.mjs:111`), and it would multiply lint memory on a machine whose gates are budgeted. It would also pass `variant="primary"`, which the owner asked to refuse. |
| Syntactic, a translation key is the argument of any call named `t` | Cheap | Any local function named `t` would carry a magic string through. |
| **Syntactic, the translator traced to the i18n seam** | No program, deterministic. The seam is already the only way to a translator, and the compiler still checks the key against the catalog. | A translator handed in through a prop is refused. None exists today: every one of the 149 keys comes from `useAppTranslator`. |
| `no-restricted-syntax` selectors | No new rule | A selector cannot resolve a binding, read a file suffix and a JSX ancestor together, or name an owner, and the option is replace-not-merge across override blocks (`eslint.rules.mjs:465`). |

## Decision 2 — the constant a call site passes

A literal leaves the call site for a named member of a constant owned by the unit that defines
the value:

- **A `ui/` or template block's variant, tone, size or name.**
  - The block's `*.constant.ts` declares one `as const` object per variant:
    `export const BUTTON_VARIANT = { GHOST: 'ghost', PRIMARY: 'primary', SECONDARY: 'secondary' } as const`.
  - The existing list derives from it (`BUTTON_VARIANT_VARIANTS = Object.values(BUTTON_VARIANT)`)
    and so does the union, so the block's constant test still holds them to its `tv` config.
  - The block's barrel exports it, and a call site passes `variant={BUTTON_VARIANT.PRIMARY}`.
  - A screen renders only templates (decision 0004), so a template re-exports a `ui/` constant
    it passes through, and a screen reads it from the template's barrel. The import rules
    `local/screen-imports-templates` and `local/template-imports-ui` stay as they are.
- **A value of one screen or one block:** its own `*.constant.ts`.
- **A value two or more screens use:** the app's `src/constants/`, created on first use
  (`docs/architecture/mobile.md` § 2).
- **A domain's codes, keys and sample data:** the domain's `src/services/<Domain>/<domain>.constant.ts`.
  The Items sample data moves from `itemsSource.helper.ts` into `itemsSource.constant.ts`.
- **A vendor's own string:** the seam that wraps the vendor, typed by the vendor's type
  (`satisfies`).
- **A package's value:** a `*.constant.ts` beside the file in that package, or
  `*.constant.mjs` for the plain modules of `packages/tooling`.

### Options considered

| Option | For | Against |
| ------ | --- | ------- |
| A TypeScript `enum` per variant (`ButtonVariantEnum.PRIMARY`) | Matches the `{Name}Enum` naming of §4 | A string enum member is not assignable to its literal type. The `tv` configs and `VariantUnionsType` read literal unions, so every block's typing would change, and a JSON or a test value `'primary'` would no longer type-check. |
| **An `as const` object, union and list derived from it** | Literal types survive. One source of truth, the pattern packages/core already uses (`ServiceErrorCodeEnum`). The existing list and its test keep working. | One more export per variant. |
| Keep the arrays and index them (`BUTTON_VARIANT_VARIANTS[1]`) | No new export | An index says nothing, and `no-magic-numbers` refuses it. |

## Why these

The rule must hold on the shared machine at lint speed, and it must refuse what the owner named:
a prop value, a comparison, a default. A syntactic detector does both, and it is the only shape
the report can share, since the report must not build a TypeScript program either.

The `as const` object gives each value one name and keeps every literal type the components
already rely on. It moves the value only as far as its owner, so the fractal rule decides the
file, not the rule.
