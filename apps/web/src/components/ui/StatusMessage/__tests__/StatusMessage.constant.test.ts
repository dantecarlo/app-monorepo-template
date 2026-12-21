import { describe, expect, expectTypeOf, test } from 'vitest'

import { STATUS_MESSAGE_TONE_VARIANTS } from '@/components/ui/StatusMessage/StatusMessage.constant'
import { statusMessageVariants } from '@/components/ui/StatusMessage/StatusMessage.style'
import type {
  IStatusMessageProps,
  StatusMessageToneType
} from '@/components/ui/StatusMessage/StatusMessage.type'
import type { VariantUnionsType } from '@/components/ui/variants.type'

describe('StatusMessage constants', () => {
  test('its variant unions are the variants of its tv config', () => {
    expectTypeOf<
      VariantUnionsType<typeof statusMessageVariants>
    >().toEqualTypeOf<{
      tone: StatusMessageToneType
    }>()
    expectTypeOf<
      IStatusMessageProps['tone']
    >().toEqualTypeOf<StatusMessageToneType>()
    expect(STATUS_MESSAGE_TONE_VARIANTS).toEqual(
      Object.keys(statusMessageVariants.variants.tone)
    )
  })
})
