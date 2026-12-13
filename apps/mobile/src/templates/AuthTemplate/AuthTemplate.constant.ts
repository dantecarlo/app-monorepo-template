import { AuthFieldKindEnum } from '@app/ui-contracts'

import type { IAuthFieldProps } from '@/components/ui/AuthField/AuthField.type'

// What each kind of sign-in field is on a phone: the keyboard it opens, the
// autofill hint a password manager reads, and whether it masks its value.
export const AUTH_TEMPLATE_FIELD_INPUT: Record<
  AuthFieldKindEnum,
  Pick<
    IAuthFieldProps,
    'autoCapitalize' | 'autoComplete' | 'isPassword' | 'keyboardType'
  >
> = {
  [AuthFieldKindEnum.EMAIL]: {
    autoCapitalize: 'none',
    autoComplete: 'email',
    keyboardType: 'email-address'
  },
  [AuthFieldKindEnum.PASSWORD]: {
    autoComplete: 'password',
    isPassword: true
  },
  [AuthFieldKindEnum.TEXT]: {}
}
