import type { ButtonHTMLAttributes } from 'react'

import type { IconNameType } from '@/components/ui/Icon/Icon.component'
import type { IconButtonVariantType } from '@/components/ui/IconButton/IconButton.constant'

export interface IIconButtonProps {
  accessibilityLabel: string
  name: IconNameType
  onClick?: ButtonHTMLAttributes<HTMLButtonElement>['onClick']
  variant?: IconButtonVariantType
}
