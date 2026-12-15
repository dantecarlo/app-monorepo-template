import type { TextInputProps } from 'react-native'
import type { StyleProp, ViewStyle } from 'react-native'

export interface IAuthFieldProps {
  autoCapitalize?: TextInputProps['autoCapitalize']
  autoComplete?: TextInputProps['autoComplete']
  helperText?: string
  hidePasswordLabel: string
  isError?: boolean
  isPassword?: boolean
  keyboardType?: TextInputProps['keyboardType']
  label?: string
  onChangeText?: TextInputProps['onChangeText']
  placeholder?: string
  showPasswordLabel: string
  value?: string
}

export interface IUseAuthFieldParams {
  isError: boolean
  isPassword: boolean
}

export interface IUseAuthFieldResult {
  onBlur: () => void
  onFocus: () => void
  onTogglePassword: () => void
  secureEntry: boolean
  showPassword: boolean
  wrapperStyle: StyleProp<ViewStyle>
}
