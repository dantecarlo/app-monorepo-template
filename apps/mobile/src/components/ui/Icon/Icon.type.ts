import type { ICON_NAME } from '@/components/ui/Icon/Icon.constant'

export type IconNameType = (typeof ICON_NAME)[keyof typeof ICON_NAME]

export interface IIconProps {
  color?: string
  decorative?: boolean
  label?: string
  name: IconNameType
  size?: number
}
