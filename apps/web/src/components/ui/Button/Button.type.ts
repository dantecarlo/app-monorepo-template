import type { ButtonHTMLAttributes, ReactNode } from 'react'

import type {
  BUTTON_SIZE_VARIANTS,
  BUTTON_VARIANT_VARIANTS
} from '@/components/ui/Button/Button.constant'

export type ButtonSizeType = (typeof BUTTON_SIZE_VARIANTS)[number]

export type ButtonVariantType = (typeof BUTTON_VARIANT_VARIANTS)[number]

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
