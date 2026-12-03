import type { IconNameType } from '@/components/ui/Icon/Icon.component'

export interface IScreenHeaderProps {
  actionLabel?: string
  actionName?: IconNameType
  backLabel: string
  /** The divider a header takes once the content scrolls under it. */
  elevated?: boolean
  onAction?: () => void
  onBack?: () => void
  title: string
}
