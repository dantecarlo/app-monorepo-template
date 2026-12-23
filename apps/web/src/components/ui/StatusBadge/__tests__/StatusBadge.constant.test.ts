import { describe, expect, expectTypeOf, test } from 'vitest'

import { STATUS_BADGE_TONE } from '@/components/ui/StatusBadge/StatusBadge.constant'
import {
  statusBadgeDotVariants,
  statusBadgeVariants
} from '@/components/ui/StatusBadge/StatusBadge.style'
import type {
  IStatusBadgeProps,
  StatusBadgeToneType
} from '@/components/ui/StatusBadge/StatusBadge.type'
import type { VariantUnionsType } from '@/components/ui/variants.type'

describe('StatusBadge constants', () => {
  test('its variant unions are the variants of its tv config', () => {
    expectTypeOf<
      VariantUnionsType<typeof statusBadgeDotVariants>
    >().toEqualTypeOf<{
      tone: StatusBadgeToneType
    }>()
    expectTypeOf<
      VariantUnionsType<typeof statusBadgeVariants>
    >().toEqualTypeOf<{
      tone: StatusBadgeToneType
    }>()
    expectTypeOf<IStatusBadgeProps['tone']>().toEqualTypeOf<
      StatusBadgeToneType | undefined
    >()
    expect(Object.values(STATUS_BADGE_TONE)).toEqual(
      Object.keys(statusBadgeDotVariants.variants.tone)
    )
    expect(Object.values(STATUS_BADGE_TONE)).toEqual(
      Object.keys(statusBadgeVariants.variants.tone)
    )
  })
})
