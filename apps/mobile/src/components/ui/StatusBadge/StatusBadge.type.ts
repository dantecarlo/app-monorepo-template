export type StatusBadgeToneType =
  | 'danger'
  | 'neutral'
  | 'success'
  | 'warning'

export interface IStatusBadgeProps {
  label: string
  tone?: StatusBadgeToneType
}
