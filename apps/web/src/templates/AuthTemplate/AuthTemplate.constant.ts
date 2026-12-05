import { AuthFieldKindEnum } from '@app/ui-contracts'

import type { IAuthFieldProps } from '@/components/ui/AuthField/AuthField.type'

// What each kind of sign-in field is on the web: its input type, the
// autocomplete hint a password manager reads, and whether it masks its value.
export const AUTH_TEMPLATE_FIELD_INPUT: Record<
  AuthFieldKindEnum,
  Pick<IAuthFieldProps, 'autoComplete' | 'isPassword' | 'type'>
> = {
  [AuthFieldKindEnum.EMAIL]: { autoComplete: 'email', type: 'email' },
  [AuthFieldKindEnum.PASSWORD]: {
    autoComplete: 'current-password',
    isPassword: true
  },
  [AuthFieldKindEnum.TEXT]: { type: 'text' }
}
