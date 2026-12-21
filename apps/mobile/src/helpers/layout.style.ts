// Shared layout styles of the mobile app: positioning only. A screen composes
// these; the look of what it places lives in a component (AGENTS.md § Styling
// lives in the components).

import { LAYOUT_WIDTH, REM_IN_PX, SPACING } from '@app/tokens'
import { StyleSheet } from 'react-native'

export const layout = StyleSheet.create({
  contentArea: {
    flex: 1
  },
  maxWidth: {
    alignSelf: 'center' as const,
    maxWidth: LAYOUT_WIDTH.content * REM_IN_PX,
    width: '100%'
  },
  screenPadding: {
    paddingHorizontal: SPACING.lg
  },
  sectionGap: {
    gap: SPACING.lg
  }
})
