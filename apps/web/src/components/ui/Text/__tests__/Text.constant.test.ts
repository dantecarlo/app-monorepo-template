import { describe, expect, expectTypeOf, test } from 'vitest'

import {
  TEXT_TONE,
  TEXT_VARIANT,
  TEXT_WEIGHT
} from '@/components/ui/Text/Text.constant'
import { textVariants } from '@/components/ui/Text/Text.style'
import type {
  ITextProps,
  TextToneType,
  TextVariantType,
  TextWeightType
} from '@/components/ui/Text/Text.type'
import type { VariantUnionsType } from '@/components/ui/variants.type'

describe('Text constants', () => {
  test('its variant unions are the variants of its tv config', () => {
    expectTypeOf<VariantUnionsType<typeof textVariants>>().toEqualTypeOf<{
      tone: TextToneType
      variant: TextVariantType
      weight: TextWeightType
    }>()
    expectTypeOf<ITextProps['tone']>().toEqualTypeOf<
      TextToneType | undefined
    >()
    expectTypeOf<ITextProps['variant']>().toEqualTypeOf<
      TextVariantType | undefined
    >()
    expectTypeOf<ITextProps['weight']>().toEqualTypeOf<
      TextWeightType | undefined
    >()
    expect(Object.values(TEXT_TONE)).toEqual(
      Object.keys(textVariants.variants.tone)
    )
    expect(Object.values(TEXT_VARIANT)).toEqual(
      Object.keys(textVariants.variants.variant)
    )
    expect(Object.values(TEXT_WEIGHT)).toEqual(
      Object.keys(textVariants.variants.weight)
    )
  })
})
