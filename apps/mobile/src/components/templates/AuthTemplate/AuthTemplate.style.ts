import { spacing } from '@app/tokens'
import { StyleSheet } from 'react-native'

export const AUTH_TEMPLATE_STYLES = StyleSheet.create({
  divider: {
    marginVertical: spacing['2xl']
  },
  form: {
    gap: spacing.lg
  },
  submit: {
    marginTop: spacing.xs
  }
})
