import { SPACING } from '@app/tokens'
import { StyleSheet } from 'react-native'

export const authTemplateStyles = StyleSheet.create({
  body: {
    flex: 1,
    justifyContent: 'center',
    paddingVertical: SPACING['3xl']
  },
  controls: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: SPACING.sm,
    justifyContent: 'flex-end',
    paddingHorizontal: SPACING.lg
  },
  divider: {
    marginVertical: SPACING['2xl']
  },
  form: {
    gap: SPACING.lg
  },
  submit: {
    marginTop: SPACING.xs
  }
})
