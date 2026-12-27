const BADGE_LABEL = 'new'

interface IBadgeProps {
  muted?: boolean
}

export const Badge = ({ muted }: IBadgeProps) => (
  <mark hidden={muted}>{BADGE_LABEL}</mark>
)
