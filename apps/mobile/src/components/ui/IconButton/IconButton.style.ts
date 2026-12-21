import { RADIUS, RN_SHADOWS } from '@app/tokens'
import { StyleSheet } from 'react-native'

import { CONTAINER_SIZE } from '@/components/ui/IconButton/IconButton.constant'
import { createThemedValues } from '@/lib/theme/createThemedStyles.helper'

export const iconButtonVariant = createThemedValues({
  build: ({ palette }) =>
    ({
      accent: {
        backgroundColor: palette.accent,
        ...RN_SHADOWS.accentGlow
      },
      glass: {
        backgroundColor: palette.glass.fill,
        borderColor: palette.glass.stroke,
        borderWidth: 1
      }
    }) as const
})

export const iconButtonStyles = StyleSheet.create({
  container: {
    alignItems: 'center',
    borderRadius: RADIUS.full,
    height: CONTAINER_SIZE,
    justifyContent: 'center',
    width: CONTAINER_SIZE
  }
})
