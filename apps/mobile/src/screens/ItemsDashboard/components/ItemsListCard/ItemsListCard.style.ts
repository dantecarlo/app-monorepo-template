import { spacing } from '@app/tokens'
import { StyleSheet } from 'react-native'

export const ITEMS_LIST_CARD_STYLES = StyleSheet.create({
  cardHeader: {
    gap: spacing.md,
    padding: spacing.xl
  },
  cardHeaderRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between'
  },
  listContent: {
    paddingBottom: spacing.sm,
    paddingHorizontal: spacing.xl
  },
  loadingIndicator: {
    paddingVertical: spacing['2xl']
  }
})
