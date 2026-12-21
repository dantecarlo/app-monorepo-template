import { SPACING } from '@app/tokens'
import { StyleSheet } from 'react-native'

export const statusTemplateStyles = StyleSheet.create({
  actions: {
    gap: SPACING.md
  },
  body: {
    flex: 1,
    justifyContent: 'center'
  }
})
