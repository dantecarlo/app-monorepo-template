import { spacing } from '@app/tokens'
import { StyleSheet } from 'react-native'

export const STATUS_TEMPLATE_STYLES = StyleSheet.create({
  actions: {
    gap: spacing.md
  },
  body: {
    flex: 1,
    justifyContent: 'center'
  }
})
