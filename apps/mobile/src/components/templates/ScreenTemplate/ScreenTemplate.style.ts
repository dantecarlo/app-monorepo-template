import { spacing } from '@app/tokens'
import { StyleSheet } from 'react-native'

import { SCREEN_TEMPLATE_DOCK_CLEARANCE } from '@/components/templates/ScreenTemplate/ScreenTemplate.constant'

export const SCREEN_TEMPLATE_STYLES = StyleSheet.create({
  content: {
    alignSelf: 'center',
    gap: spacing.lg,
    maxWidth: 428,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    width: '100%'
  },
  contentDocked: {
    paddingBottom: SCREEN_TEMPLATE_DOCK_CLEARANCE
  },
  fill: {
    flex: 1
  },
  section: {
    gap: spacing.md
  }
})
