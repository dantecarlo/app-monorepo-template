# Delta: packages/tokens

> **Change:** `2026-12-05-no-magic-strings`

## ADDED Requirements

### Requirement: TOKENS-21 — A brand's colours and the pressed opacity are tokens

The tokens package SHALL define, apart from both themes, the colours of a third party's brand
that belong to no theme, as `BRAND_COLORS`: Google's blue #4285F4, green #34A853, red #EA4335 and
yellow #FBBC05, which the Google glyph of both apps reads; and how far a pressed control fades,
as `OPACITY.pressed`, 0.7, which the mobile app reads. Neither group is in the `TOKENS`
aggregate.

**Evidence:** `packages/tokens/src/tokens.constant.ts:301-316`, `packages/tokens/src/tokens.constant.ts:331-341`, `apps/web/src/components/ui/SocialAuthButton/GoogleGlyph.constant.ts:4-7`, `apps/mobile/src/components/ui/SocialAuthButton/GoogleGlyph.constant.ts:4-7`, `apps/mobile/src/components/ui/Button/Button.constant.ts:3`

#### Scenario: the glyph colours and the pressed opacity

- **GIVEN** the tokens package
- **WHEN** `BRAND_COLORS` and `OPACITY` are read
- **THEN** they hold Google's four colours and a pressed opacity of 0.7
- **Test:** `packages/tokens/src/__tests__/tokens.constant.test.ts` › "the Google glyph colours and the pressed opacity are tokens"
