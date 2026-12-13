import {
  FONT_FAMILY,
  FONT_SIZE,
  RADIUS,
  RN_SHADOWS,
  SPACING
} from '@app/tokens'

import {
  MODAL_CLOSE_ICON_SIZE,
  MODAL_GRABBER_HEIGHT,
  MODAL_GRABBER_WIDTH
} from '@/components/ui/Modal/Modal.constant'
import { createThemedStyles } from '@/lib/theme/createThemedStyles.helper'

export const modalStyles = createThemedStyles({
  build: ({ palette }) => ({
    closeGlyph: {
      color: palette.text.secondary,
      fontFamily: FONT_FAMILY.body,
      fontSize: MODAL_CLOSE_ICON_SIZE,
      lineHeight: MODAL_CLOSE_ICON_SIZE
    },
    closePressable: {
      padding: SPACING.xs
    },
    grabber: {
      alignSelf: 'center',
      backgroundColor: palette.glass.stroke,
      borderRadius: RADIUS.full,
      height: MODAL_GRABBER_HEIGHT,
      marginBottom: SPACING.sm,
      width: MODAL_GRABBER_WIDTH
    },
    header: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: SPACING.md
    },
    panel: {
      ...RN_SHADOWS.card,
      backgroundColor: palette.glass.fill,
      borderColor: palette.glass.stroke,
      borderRadius: RADIUS.xl,
      borderWidth: 1,
      paddingBottom: SPACING['2xl'],
      paddingHorizontal: SPACING.xl,
      paddingTop: SPACING.lg,
      width: '100%'
    },
    scrim: {
      backgroundColor: palette.scrim,
      bottom: 0,
      left: 0,
      position: 'absolute',
      right: 0,
      top: 0
    },
    title: {
      color: palette.text.primary,
      flex: 1,
      fontFamily: FONT_FAMILY.display,
      fontSize: FONT_SIZE.heading.size,
      lineHeight: FONT_SIZE.heading.lineHeight
    },
    viewport: {
      flex: 1,
      justifyContent: 'flex-end'
    }
  })
})
