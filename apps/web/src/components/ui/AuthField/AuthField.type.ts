import type { InputHTMLAttributes } from 'react'
import type { HTMLInputTypeAttribute } from 'react'

export interface IAuthFieldProps {
  autoComplete?: InputHTMLAttributes<HTMLInputElement>['autoComplete']
  helperText?: string
  hidePasswordLabel: string
  id?: string
  isError?: boolean
  isPassword?: boolean
  label?: string
  onChange?: InputHTMLAttributes<HTMLInputElement>['onChange']
  placeholder?: string
  showPasswordLabel: string
  type?: HTMLInputTypeAttribute
  value?: InputHTMLAttributes<HTMLInputElement>['value']
}

export interface IUseAuthFieldParams {
  hasHelper: boolean
  hasLabel: boolean
  id?: string
  isError: boolean
  isPassword: boolean
  type?: HTMLInputTypeAttribute
}

export interface IUseAuthFieldResult {
  helperId?: string
  inputType: HTMLInputTypeAttribute
  labelId?: string
  onTogglePassword: () => void
  showPassword: boolean
  wrapperClass: string
}
