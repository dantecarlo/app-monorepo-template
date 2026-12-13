import { spacing } from '@app/tokens'
import { StyleSheet } from 'react-native'

export const AUTH_TEMPLATE_STYLES = StyleSheet.create({
  body: {
    flex: 1,
    justifyContent: 'center',
    paddingVertical: spacing['3xl']
  },
  controls: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
    justifyContent: 'flex-end',
    paddingHorizontal: spacing.lg
  },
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
