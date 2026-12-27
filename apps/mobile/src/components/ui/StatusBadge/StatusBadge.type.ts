import type { STATUS_BADGE_TONE } from '@/components/ui/StatusBadge/StatusBadge.constant'

export type StatusBadgeToneType =
  (typeof STATUS_BADGE_TONE)[keyof typeof STATUS_BADGE_TONE]

export interface IStatusBadgeProps {
  label: string
  tone?: StatusBadgeToneType
}
