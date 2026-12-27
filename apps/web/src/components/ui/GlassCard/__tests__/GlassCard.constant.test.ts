import { describe, expect, expectTypeOf, test } from 'vitest'

import {
  GLASS_CARD_PADDING,
  GLASS_CARD_RADIUS
} from '@/components/ui/GlassCard/GlassCard.constant'
import { glassCardVariants } from '@/components/ui/GlassCard/GlassCard.style'
import type {
  GlassCardPaddingType,
  GlassCardRadiusType,
  IGlassCardProps
} from '@/components/ui/GlassCard/GlassCard.type'
import type { VariantUnionsType } from '@/components/ui/variants.type'

describe('GlassCard constants', () => {
  test('its variant unions are the variants of its tv config', () => {
    expectTypeOf<
      VariantUnionsType<typeof glassCardVariants>
    >().toEqualTypeOf<{
      padding: GlassCardPaddingType
      radius: GlassCardRadiusType
    }>()
    expectTypeOf<IGlassCardProps['padding']>().toEqualTypeOf<
      GlassCardPaddingType | undefined
    >()
    expectTypeOf<IGlassCardProps['radius']>().toEqualTypeOf<
      GlassCardRadiusType | undefined
    >()
    expect(Object.values(GLASS_CARD_PADDING)).toEqual(
      Object.keys(glassCardVariants.variants.padding)
    )
    expect(Object.values(GLASS_CARD_RADIUS)).toEqual(
      Object.keys(glassCardVariants.variants.radius)
    )
  })
})
