import { LAYOUT_WIDTH, REM_IN_PX, SPACING } from '@app/tokens'
import { StyleSheet } from 'react-native'

import {
  SCREEN_TEMPLATE_FLOATING_CLEARANCE,
  screenTemplateFloatingOffset
} from '@/templates/ScreenTemplate/ScreenTemplate.constant'

export const screenTemplateStyles = StyleSheet.create({
  content: {
    alignSelf: 'center',
    flexGrow: 1,
    gap: SPACING.lg,
    maxWidth: LAYOUT_WIDTH.content * REM_IN_PX,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.lg,
    width: '100%'
  },
  contentClearance: {
    paddingBottom: SCREEN_TEMPLATE_FLOATING_CLEARANCE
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
