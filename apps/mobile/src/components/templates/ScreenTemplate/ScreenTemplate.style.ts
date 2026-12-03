import { spacing } from '@app/tokens'
import { StyleSheet } from 'react-native'

export const SCREEN_TEMPLATE_STYLES = StyleSheet.create({
  content: {
    alignSelf: 'center',
    gap: spacing.lg,
    maxWidth: 428,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    width: '100%'
  },
  fill: {
    flex: 1
  },
  section: {
    gap: spacing.md
  }
})
