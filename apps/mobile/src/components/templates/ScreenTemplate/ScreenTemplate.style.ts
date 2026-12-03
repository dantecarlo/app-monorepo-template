import { layoutWidth, REM_IN_PX, spacing } from '@app/tokens'
import { StyleSheet } from 'react-native'

import {
  SCREEN_TEMPLATE_FLOATING_CLEARANCE,
  SCREEN_TEMPLATE_FLOATING_OFFSET
} from '@/components/templates/ScreenTemplate/ScreenTemplate.constant'

export const SCREEN_TEMPLATE_STYLES = StyleSheet.create({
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
    paddingBottom: SCREEN_TEMPLATE_FLOATING_CLEARANCE
  },
  fill: {
    flex: 1
  },
  floating: {
    alignItems: 'center',
    bottom: SCREEN_TEMPLATE_FLOATING_OFFSET,
    left: 0,
    pointerEvents: 'box-none',
    position: 'absolute',
    right: 0
  }
})
