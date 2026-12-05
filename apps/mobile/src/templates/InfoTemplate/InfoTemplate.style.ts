import { spacing } from '@app/tokens'
import { StyleSheet } from 'react-native'

export const INFO_TEMPLATE_STYLES = StyleSheet.create({
  footer: {
    alignItems: 'center',
    gap: spacing.md
  },
  footerAction: {
    alignSelf: 'stretch'
  },
  section: {
    gap: spacing.sm
  }
})
