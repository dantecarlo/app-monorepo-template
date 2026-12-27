import type { IconNameType } from '@/components/ui/Icon/Icon.component'
import type { ICON_BUTTON_VARIANT } from '@/components/ui/IconButton/IconButton.constant'

export type IconButtonVariantType =
  (typeof ICON_BUTTON_VARIANT)[keyof typeof ICON_BUTTON_VARIANT]

export interface IIconButtonProps {
  accessibilityLabel: string
  name: IconNameType
  onPress: () => void
  variant?: IconButtonVariantType
}
