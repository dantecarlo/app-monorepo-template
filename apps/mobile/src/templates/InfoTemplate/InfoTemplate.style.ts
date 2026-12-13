import { SPACING } from '@app/tokens'
import { StyleSheet } from 'react-native'

export const infoTemplateStyles = StyleSheet.create({
  footer: {
    alignItems: 'center',
    gap: SPACING.md
  },
  footerAction: {
    alignSelf: 'stretch'
  },
  section: {
    gap: SPACING.sm
  }
})
