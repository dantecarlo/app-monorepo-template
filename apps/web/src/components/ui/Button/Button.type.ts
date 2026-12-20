import type { ButtonHTMLAttributes, ReactNode } from 'react'

import type {
  BUTTON_SIZE_VARIANTS,
  BUTTON_VARIANT_VARIANTS
} from '@/components/ui/Button/Button.constant'

export type ButtonSizeType = (typeof BUTTON_SIZE_VARIANTS)[number]

export type ButtonVariantType = (typeof BUTTON_VARIANT_VARIANTS)[number]

/**
 * What a button that opens, describes or toggles something tells assistive
 * technology. TypeScript accepts any hyphenated attribute in JSX, so one a
 * block does not name here is dropped with no error.
 */
export type ButtonAriaPropsType = Pick<
  ButtonHTMLAttributes<HTMLButtonElement>,
  | 'aria-controls'
  | 'aria-describedby'
  | 'aria-expanded'
  | 'aria-haspopup'
  | 'aria-pressed'
>

export interface IButtonProps extends ButtonAriaPropsType {
  children?: ReactNode
  disabled?: boolean
  fullWidth?: boolean
  isLoading?: boolean
  onClick?: ButtonHTMLAttributes<HTMLButtonElement>['onClick']
  size?: ButtonSizeType
  type?: ButtonHTMLAttributes<HTMLButtonElement>['type']
  variant?: ButtonVariantType
}
