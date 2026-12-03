import type { FormEvent, ReactNode } from 'react'

import type { IAuthFieldProps } from '@/components/ui/AuthField/AuthField.type'

// One field of the form: the AuthField props a screen fills, its id required
// so its label is wired to its input.
export type AuthTemplateFieldType = Pick<
  IAuthFieldProps,
  | 'autoComplete'
  | 'helperText'
  | 'isError'
  | 'isPassword'
  | 'label'
  | 'onChange'
  | 'placeholder'
  | 'type'
  | 'value'
> & { id: string }

export interface IAuthTemplateSocial {
  dividerLabel: string
  label: string
  loadingLabel: string
  onPress?: () => void
}

export interface IAuthTemplateProps {
  brandLabel: string
  fields: AuthTemplateFieldType[]
  hidePasswordLabel: string
  logo?: ReactNode
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  showPasswordLabel: string
  /** A sign-in with another provider, under a divider. */
  social?: IAuthTemplateSocial
  submitDisabled?: boolean
  submitLabel: string
  subtitle?: string
  title: string
}
