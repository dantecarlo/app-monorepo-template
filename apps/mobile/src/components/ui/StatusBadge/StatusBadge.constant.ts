import type { StatusBadgeToneType } from '@/components/ui/StatusBadge/StatusBadge.type'
import { createThemedValues } from '@/lib/theme/createThemedStyles.helper'

export const STATUS_BADGE_DOT_SIZE = 6
export const STATUS_BADGE_H_PADDING = 10
export const STATUS_BADGE_V_PADDING = 4

export const statusBadgeToneColors = createThemedValues({
  build: ({
    palette
  }): Record<
    StatusBadgeToneType,
    { bg: string; dot: string; text: string }
  > => ({
    danger: {
      bg: palette.dangerTint,
      dot: palette.danger,
      text: palette.danger
    },
    neutral: {
      bg: palette.neutralTint,
      dot: palette.text.secondary,
      text: palette.text.secondary
    },
    success: {
      bg: palette.successTint,
      dot: palette.success,
      text: palette.success
    },
    warning: {
      bg: palette.warningTint,
      dot: palette.warning,
      text: palette.warning
    }
  })
})

// The options of the block's variant, by name: a call site passes a member.
export const STATUS_BADGE_TONE = {
  DANGER: 'danger',
  NEUTRAL: 'neutral',
  SUCCESS: 'success',
  WARNING: 'warning'
} as const
