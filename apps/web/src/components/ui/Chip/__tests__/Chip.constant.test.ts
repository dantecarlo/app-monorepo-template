import { describe, expect, expectTypeOf, test } from 'vitest'

import { CHIP_VARIANT } from '@/components/ui/Chip/Chip.constant'
import { chipVariants } from '@/components/ui/Chip/Chip.style'
import type {
  ChipVariantType,
  IChipProps
} from '@/components/ui/Chip/Chip.type'
import type { VariantUnionsType } from '@/components/ui/variants.type'

describe('Chip constants', () => {
  test('its variant unions are the variants of its tv config', () => {
    expectTypeOf<VariantUnionsType<typeof chipVariants>>().toEqualTypeOf<{
      variant: ChipVariantType
    }>()
    expectTypeOf<IChipProps['variant']>().toEqualTypeOf<
      ChipVariantType | undefined
    >()
    expect(Object.values(CHIP_VARIANT)).toEqual(
      Object.keys(chipVariants.variants.variant)
    )
  })
})
