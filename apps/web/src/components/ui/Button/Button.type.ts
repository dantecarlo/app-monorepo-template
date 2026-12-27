import type { ButtonHTMLAttributes, ReactNode } from 'react'

import type {
  BUTTON_SIZE,
  BUTTON_VARIANT
} from '@/components/ui/Button/Button.constant'

export type ButtonSizeType = (typeof BUTTON_SIZE)[keyof typeof BUTTON_SIZE]

export type ButtonVariantType =
  (typeof BUTTON_VARIANT)[keyof typeof BUTTON_VARIANT]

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
