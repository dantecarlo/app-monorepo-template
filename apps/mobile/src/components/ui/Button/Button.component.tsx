import { ActivityIndicator, Pressable } from 'react-native'

import {
  BUTTON_SIZE,
  BUTTON_SPINNER_COLOR,
  BUTTON_VARIANT,
  PRESS_OPACITY
} from '@/components/ui/Button/Button.constant'
import {
  BUTTON_BASE_CLASS,
  BUTTON_FULL_WIDTH_CLASS,
  BUTTON_SIZE_CLASS,
  BUTTON_TEXT_BASE_CLASS,
  BUTTON_TEXT_SIZE_CLASS,
  BUTTON_TEXT_VARIANT_CLASS,
  BUTTON_VARIANT_CLASS
} from '@/components/ui/Button/Button.style'
import type { IButtonProps } from '@/components/ui/Button/Button.type'
import { Text } from '@/components/ui/Text/Text.component'
import { joinClassNames } from '@/helpers/classNames.helper'
import { useAppTranslator } from '@/lib/i18n/useAppTranslator.hook'

export const Button = ({
  accessibilityLabel,
  children,
  disabled,
  fullWidth = false,
  isLoading = false,
  onPress,
  size = BUTTON_SIZE.MD,
  variant = BUTTON_VARIANT.PRIMARY
}: IButtonProps) => {
  const { t } = useAppTranslator()
  const isDisabled = disabled ?? isLoading

  const containerClass = joinClassNames({
    classNames: [
      BUTTON_BASE_CLASS,
      BUTTON_SIZE_CLASS[size],
      BUTTON_VARIANT_CLASS[variant],
      fullWidth && BUTTON_FULL_WIDTH_CLASS
    ]
  })

  const textClass = joinClassNames({
    classNames: [
      BUTTON_TEXT_BASE_CLASS,
      BUTTON_TEXT_SIZE_CLASS[size],
      BUTTON_TEXT_VARIANT_CLASS[variant]
    ]
  })

  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      accessibilityState={{ busy: isLoading, disabled: isDisabled }}
      className={containerClass}
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) =>
        pressed && !isDisabled ? [{ opacity: PRESS_OPACITY }] : []
      }
    >
      {isLoading ? (
        <ActivityIndicator
          accessibilityLabel={t({ key: 'common.loading' })}
          color={BUTTON_SPINNER_COLOR}
        />
      ) : (
        <Text className={textClass}>{children}</Text>
      )}
    </Pressable>
  )
}
