import type { ReactNode } from 'react'

// What a sign-in field holds; each app maps it to its own input props.
export enum AuthFieldKindEnum {
  EMAIL = 'email',
  PASSWORD = 'password',
  TEXT = 'text'
}

export interface IAuthTemplateFieldContract {
  helperText?: string
  /** The field's key in the list, and the id its label is wired to. */
  id: string
  isError?: boolean
  kind: AuthFieldKindEnum
  label: string
  onChangeValue: (value: string) => void
  placeholder?: string
  value: string
}

export interface IAuthTemplateSocialContract {
  dividerLabel: string
  isSubmitting?: boolean
  label: string
  /** What a screen reader hears while the sign-in runs. */
  loadingLabel: string
  onPress?: () => void
}

export interface IAuthTemplateContract {
  brandLabel: string
  fields: IAuthTemplateFieldContract[]
  hidePasswordLabel: string
  isSubmitting?: boolean
  logo?: ReactNode
  onSubmit: () => void
  showPasswordLabel: string
  /** A sign-in with another provider, under a divider. */
  social?: IAuthTemplateSocialContract
  submitDisabled?: boolean
  submitLabel: string
  subtitle?: string
  title: string
}
