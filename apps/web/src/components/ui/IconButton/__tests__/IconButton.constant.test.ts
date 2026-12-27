import { describe, expect, expectTypeOf, test } from 'vitest'

import { ICON_BUTTON_VARIANT } from '@/components/ui/IconButton/IconButton.constant'
import { iconButtonVariants } from '@/components/ui/IconButton/IconButton.style'
import type {
  IconButtonVariantType,
  IIconButtonProps
} from '@/components/ui/IconButton/IconButton.type'
import type { VariantUnionsType } from '@/components/ui/variants.type'

describe('IconButton constants', () => {
  test('its variant unions are the variants of its tv config', () => {
    expectTypeOf<
      VariantUnionsType<typeof iconButtonVariants>
    >().toEqualTypeOf<{
      variant: IconButtonVariantType
    }>()
    expectTypeOf<IIconButtonProps['variant']>().toEqualTypeOf<
      IconButtonVariantType | undefined
    >()
    expect(Object.values(ICON_BUTTON_VARIANT)).toEqual(
      Object.keys(iconButtonVariants.variants.variant)
    )
  })
})
