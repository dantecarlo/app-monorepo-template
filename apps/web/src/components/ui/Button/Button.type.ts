import type { ButtonHTMLAttributes, ReactNode } from 'react'

import type {
  ButtonSizeType,
  ButtonVariantType
} from '@/components/ui/Button/Button.constant'

export interface IButtonProps {
  children?: ReactNode
  disabled?: boolean
  fullWidth?: boolean
  isLoading?: boolean
  onClick?: ButtonHTMLAttributes<HTMLButtonElement>['onClick']
  size?: ButtonSizeType
  type?: ButtonHTMLAttributes<HTMLButtonElement>['type']
  variant?: ButtonVariantType
}
