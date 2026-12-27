import { View } from 'react-native'

import {
  CHIP_DOT_SIZE_CLASS,
  CHIP_VARIANT
} from '@/components/ui/Chip/Chip.constant'
import {
  CHIP_BASE_CLASS,
  CHIP_TEXT_BASE_CLASS,
  CHIP_TEXT_VARIANT_CLASS,
  CHIP_VARIANT_CLASS
} from '@/components/ui/Chip/Chip.style'
import type { IChipProps } from '@/components/ui/Chip/Chip.type'
import { Text } from '@/components/ui/Text/Text.component'
import { joinClassNames } from '@/helpers/classNames.helper'

export const Chip = ({
  children,
  variant = CHIP_VARIANT.NEUTRAL,
  withDot
}: IChipProps) => {
  const containerClass = joinClassNames({
    classNames: [CHIP_BASE_CLASS, CHIP_VARIANT_CLASS[variant]]
  })

  const textClass = joinClassNames({
    classNames: [CHIP_TEXT_BASE_CLASS, CHIP_TEXT_VARIANT_CLASS[variant]]
  })

  return (
    <View accessible={false} className={containerClass}>
      {withDot === true && (
        <View
          accessibilityElementsHidden
          className={CHIP_DOT_SIZE_CLASS}
        />
      )}
      <Text className={textClass}>{children}</Text>
    </View>
  )
}
