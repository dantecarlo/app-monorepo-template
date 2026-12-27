import type {
  BUTTON_SIZE_VARIANTS,
  BUTTON_VARIANT_VARIANTS
} from '@/components/ui/Button/Button.constant'

export type ButtonSizeType = (typeof BUTTON_SIZE_VARIANTS)[number]

export type ButtonVariantType = (typeof BUTTON_VARIANT_VARIANTS)[number]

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
