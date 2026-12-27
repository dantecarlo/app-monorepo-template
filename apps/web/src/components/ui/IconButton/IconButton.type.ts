import type { ButtonHTMLAttributes } from 'react'

import type { ButtonAriaPropsType } from '@/components/ui/Button/Button.type'
import type { IconNameType } from '@/components/ui/Icon/Icon.component'
import type { ICON_BUTTON_VARIANT } from '@/components/ui/IconButton/IconButton.constant'

export type IconButtonVariantType =
  (typeof ICON_BUTTON_VARIANT)[keyof typeof ICON_BUTTON_VARIANT]

export interface IIconButtonProps extends ButtonAriaPropsType {
  accessibilityLabel: string
  disabled?: boolean
  name: IconNameType
  onClick?: ButtonHTMLAttributes<HTMLButtonElement>['onClick']
  variant?: IconButtonVariantType
}
