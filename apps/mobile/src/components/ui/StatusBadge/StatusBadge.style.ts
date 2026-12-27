import { FONT_FAMILY, FONT_SIZE, RADIUS } from '@app/tokens'
import { StyleSheet } from 'react-native'

import {
  STATUS_BADGE_DOT_SIZE,
  STATUS_BADGE_H_PADDING,
  STATUS_BADGE_V_PADDING
} from '@/components/ui/StatusBadge/StatusBadge.constant'

export const statusBadgeStyles = StyleSheet.create({
  dot: {
    borderRadius: RADIUS.full,
    height: STATUS_BADGE_DOT_SIZE,
    width: STATUS_BADGE_DOT_SIZE
  },
  label: {
    fontFamily: FONT_FAMILY.body,
    fontSize: FONT_SIZE.caption.size,
    lineHeight: FONT_SIZE.caption.lineHeight
  },
  pill: {
    alignItems: 'center',
    borderRadius: RADIUS.full,
    flexDirection: 'row',
    gap: STATUS_BADGE_DOT_SIZE,
    paddingHorizontal: STATUS_BADGE_H_PADDING,
    paddingVertical: STATUS_BADGE_V_PADDING
  }
})
