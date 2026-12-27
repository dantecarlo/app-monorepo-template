# @app/tokens

Every design-token value of both apps, light and dark, in one source, and the generator that
writes every output from it (decision 59 of `docs/INIT_AND_HARNESS_PLAN.md`).

| File                        | What it is                                                                              | Written by     |
| --------------------------- | --------------------------------------------------------------------------------------- | -------------- |
| `src/tokens.constant.ts`    | The source: colours per theme, brand colours, spacing, insets, widths, radii, fonts, shadows, motion, opacity | hand |
| `scripts/generate.mjs`      | The generator                                                                           | hand           |
| `theme.css`                 | The web theme, imported by `apps/web/src/app/globals.css` as `@app/tokens/theme.css`   | the generator  |
| `tailwind-preset.cjs`       | The NativeWind preset `apps/mobile/tailwind.config.js` loads                            | the generator  |
| `src/themeVars.constant.ts` | The mobile theme variables, `THEME_VARS`, exported from `@app/tokens`                    | the generator  |
| `src/themeNames.constant.ts` | The name of every token utility of the web theme, `THEME_NAMES`, exported from `@app/tokens` | the generator |

React Native styles import the source directly (`COLORS`, `SPACING`, `THEMES[active]`).

## Adding or changing a token

1. Write the value in `src/tokens.constant.ts`. A colour that never changes with the theme goes in
   `SHARED_COLORS`; a themed colour goes in both `DARK_COLORS` and `LIGHT_COLORS`, under the same key
   (it may hold one value in both, like `knob.on`); a third party's colours, in no theme, go in
   `BRAND_COLORS`. A colour group keeps the name `<GROUP>_COLORS`: `local/style-token-values` reads
   the members of those consts, by syntax, to name the token a raw colour should read. An exported
   group is theme-invariant and is named by its path (`SHARED_COLORS.accent`); an unexported one is
   a theme's (`DARK_COLORS`, `LIGHT_COLORS`), and a key path in both themes is one token, named by
   its utility (`danger`, so `bg-danger`). A value only another const repeats, such as a shadow's
   `shadowColor`, is no colour token.
2. Run `pnpm --filter @app/tokens generate`. It rewrites the outputs that changed and lists them.
3. Commit the source with the files it wrote.

Never edit a generated file: each starts with a header that says so, `.prettierignore` lists them,
and `pnpm verify:theme-sync` (inside `pnpm validate`) regenerates every output in memory and fails,
naming the file and its first differing line, while one differs from its regeneration.

## How a token is named

An output names a token by its key path in kebab case: `themes.dark.bg.base` is `bg-base`,
`accentSurface` is `accent-surface`, `fontSize.amountHero` is `amount-hero`, `inset.pillX` is
`pill-x`. So the source key decides the utility (`bg-bg-base`, `px-pill-x`, `text-amount-hero`).

| Source group                                    | Web theme (`theme.css`)                                         | NativeWind preset              |
| ----------------------------------------------- | --------------------------------------------------------------- | ------------------------------ |
| themed colour                                   | `--c-<name>` per theme, `--color-<name>: var(--c-<name>)`       | `colors`, `var(--c-<name>)`    |
| `SHARED_COLORS`                                 | `--color-<name>`, a literal                                     | `colors`                       |
| `SPACING`, `INSET`                              | `--spacing-<name>` in `@theme inline`                           | `spacing`                      |
| `LAYOUT_WIDTH`                                  | `--container-<name>` in `@theme inline` (`max-w-<name>`)        | `maxWidth`                     |
| `RADIUS`                                        | `--radius-<name>` in `@theme inline`                            | `borderRadius`                 |
| `FONT_SIZE`, `GLYPH_SIZE`                       | `--text-<name>` (and `--line-height`) in `@theme inline`        | `fontSize`                     |
| `FONT_FAMILY`, `WEB_FONT_VARIABLE`, `FONT_FALLBACK` | `--font-<name>: var(<loader variable>), <family>, <fallback>`   | `fontFamily`                   |
| `SHADOWS`                                       | `--shadow-<name>`                                               | `boxShadow`                    |
| `MOTION`                                        | `--duration-<name>`, `--ease-<name>`                            | —                              |
| `BRAND_COLORS`, `OPACITY`                       | —                                                               | —                              |

`BRAND_COLORS` (a third party's marks, such as the four colours of the Google glyph) and `OPACITY`
(how far a pressed control fades, `OPACITY.pressed`) reach no output: a block imports them from
`@app/tokens` and reads them by path, as `local/style-token-values` names them for a raw value.

The themed colours also reach `THEME_VARS`, `{ dark: { '--c-<name>': value }, light: … }`, the map
NativeWind's `vars()` takes. The preset writes each themed colour as `var(--c-<name>)`, and the
mobile root layout declares the active theme's variables through `vars(THEME_VARS[theme])`, so a
NativeWind class follows the theme; a colour both themes share stays a literal.

## The theme names

`THEME_NAMES` lists, per Tailwind namespace, the name of every token of the web theme whose variable
makes a utility: `{ spacing: ['2xl', …, 'pill-x', …], shadow: ['accent-glow', …], … }`. The
generator writes it from the same tokens it writes into `theme.css`, so the two never name
different tokens. It is plain data, with no tailwind-merge type. The web's shared `tv`
(`apps/web/src/components/ui/variants.helper.ts`) registers it with tailwind-merge, so `p-sm p-lg`
keeps `p-lg` and a new token merges with no code change.

A namespace whose variables make no utility is left out. `--duration-*` is one: Tailwind 4 builds
`duration-*` from `--transition-duration-*`, so `--duration-shimmer` makes no class, and
`globals.css` reads it through `var()`. `src/__tests__/themeNames.constant.test.ts` ties the list
to `theme.css` and names that rule.

## A new consumer

A new output is one more entry in `OUTPUTS` of `scripts/generate.constant.mjs` and one render
function in `renderers` of `scripts/generate.mjs`; `verify:theme-sync` picks it up, and nothing
else changes.
