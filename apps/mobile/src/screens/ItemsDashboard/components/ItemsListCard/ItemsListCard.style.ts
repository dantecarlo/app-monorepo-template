import { SPACING } from '@app/tokens'
import { StyleSheet } from 'react-native'

export const itemsListCardStyles = StyleSheet.create({
  cardHeader: {
    gap: SPACING.md,
    padding: SPACING.xl
  },
  cardHeaderRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between'
  },
  listContent: {
    paddingBottom: SPACING.sm,
    paddingHorizontal: SPACING.xl
  },
  loadingIndicator: {
    paddingVertical: SPACING['2xl']
  }
})
