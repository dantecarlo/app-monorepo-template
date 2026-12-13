import { spacing } from '@app/tokens'
import { StyleSheet } from 'react-native'

export const statusTemplateStyles = StyleSheet.create({
  actions: {
    gap: spacing.md
  },
  body: {
    flex: 1,
    justifyContent: 'center'
  }
})
