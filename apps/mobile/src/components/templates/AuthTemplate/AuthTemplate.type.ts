import type { ReactNode } from 'react'

import type { IAuthFieldProps } from '@/components/ui/AuthField/AuthField.type'

// One field of the form: the AuthField props a screen fills, its id the key
// of the field in the list.
export type AuthTemplateFieldType = Pick<
  IAuthFieldProps,
  | 'autoCapitalize'
  | 'autoComplete'
  | 'helperText'
  | 'isError'
  | 'isPassword'
  | 'keyboardType'
  | 'label'
  | 'onChangeText'
  | 'placeholder'
  | 'value'
> & { id: string }

export interface IAuthTemplateSocial {
  dividerLabel: string
  isLoading?: boolean
  label: string
  onPress?: () => void
}

export interface IAuthTemplateProps {
  brandLabel: string
  fields: AuthTemplateFieldType[]
  hidePasswordLabel: string
  isSubmitting?: boolean
  logo?: ReactNode
  onSubmit: () => void
  showPasswordLabel: string
  /** A sign-in with another provider, under a divider. */
  social?: IAuthTemplateSocial
  submitLabel: string
  subtitle?: string
  title: string
}
