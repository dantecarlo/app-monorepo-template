import { AuthFieldKindEnum } from '@app/ui-contracts'

import { useAppTranslator } from '@/lib/i18n/useAppTranslator.hook'
import { useLoginForm } from '@/screens/Login/hooks/useLoginForm.hook'
import { LOGIN_FIELD_ID } from '@/screens/Login/Login.constant'
import { AuthTemplate } from '@/templates/AuthTemplate'

export const LoginScreen = () => {
  const { t } = useAppTranslator()
  const {
    errors,
    isSubmitting,
    onEmailChange,
    onPasswordChange,
    onSubmit,
    values
  } = useLoginForm()

  return (
    <AuthTemplate
      brandLabel={t({ key: 'app.name' })}
      fields={[
        {
          helperText:
            errors.email === undefined
              ? undefined
              : t({ key: errors.email }),
          id: LOGIN_FIELD_ID.EMAIL,
          isError: errors.email !== undefined,
          kind: AuthFieldKindEnum.EMAIL,
          label: t({ key: 'auth.login.emailLabel' }),
          onChangeValue: onEmailChange,
          placeholder: t({ key: 'auth.login.emailPlaceholder' }),
          value: values.email
        },
        {
          helperText:
            errors.password === undefined
              ? undefined
              : t({ key: errors.password }),
          id: LOGIN_FIELD_ID.PASSWORD,
          isError: errors.password !== undefined,
          kind: AuthFieldKindEnum.PASSWORD,
          label: t({ key: 'auth.login.passwordLabel' }),
          onChangeValue: onPasswordChange,
          placeholder: t({ key: 'auth.login.passwordPlaceholder' }),
          value: values.password
        }
      ]}
      hidePasswordLabel={t({ key: 'auth.login.hidePassword' })}
      isSubmitting={isSubmitting}
      onSubmit={onSubmit}
      showPasswordLabel={t({ key: 'auth.login.showPassword' })}
      submitLabel={t({ key: 'auth.login.cta' })}
      subtitle={t({ key: 'auth.login.subtitle' })}
      title={t({ key: 'auth.login.title' })}
    />
  )
}
