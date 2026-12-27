import type {
  BUTTON_SIZE,
  BUTTON_VARIANT
} from '@/components/ui/Button/Button.constant'

export type ButtonSizeType = (typeof BUTTON_SIZE)[keyof typeof BUTTON_SIZE]

export type ButtonVariantType =
  (typeof BUTTON_VARIANT)[keyof typeof BUTTON_VARIANT]

export interface IButtonProps {
  accessibilityLabel?: string
  children?: React.ReactNode
  disabled?: boolean
  fullWidth?: boolean
  isLoading?: boolean
  onPress?: () => void
  size?: ButtonSizeType
  variant?: ButtonVariantType
}
