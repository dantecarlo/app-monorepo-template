import { layoutWidth, REM_IN_PX, spacing } from '@app/tokens'
import { StyleSheet } from 'react-native'

import {
  screenTemplateFloatingClearance,
  screenTemplateFloatingOffset
} from '@/templates/ScreenTemplate/ScreenTemplate.constant'

export const screenTemplateStyles = StyleSheet.create({
  content: {
    alignSelf: 'center',
    flexGrow: 1,
    gap: spacing.lg,
    maxWidth: layoutWidth.content * REM_IN_PX,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    width: '100%'
  },
  contentClearance: {
    paddingBottom: screenTemplateFloatingClearance
  },
  fill: {
    flex: 1
  },
  floating: {
    alignItems: 'center',
    bottom: screenTemplateFloatingOffset,
    left: 0,
    pointerEvents: 'box-none',
    position: 'absolute',
    right: 0
  }
})
