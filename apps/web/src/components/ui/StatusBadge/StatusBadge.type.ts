import type { STATUS_BADGE_TONE_VARIANTS } from '@/components/ui/StatusBadge/StatusBadge.constant'

export type StatusBadgeToneType =
  (typeof STATUS_BADGE_TONE_VARIANTS)[number]

export interface IStatusBadgeProps {
  label: string
  tone?: StatusBadgeToneType
}
