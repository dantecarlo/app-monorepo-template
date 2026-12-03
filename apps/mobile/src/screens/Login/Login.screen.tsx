import { AuthFieldKindEnum } from '@app/ui-contracts'

import { AuthTemplate } from '@/components/templates/AuthTemplate'
import { useAppTranslator } from '@/lib/i18n/useAppTranslator.hook'
import { useLoginForm } from '@/screens/Login/hooks/useLoginForm.hook'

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
      brandLabel={t('app.name')}
      fields={[
        {
          helperText:
            errors.email === undefined ? undefined : t(errors.email),
          id: 'email',
          isError: errors.email !== undefined,
          kind: AuthFieldKindEnum.EMAIL,
          label: t('auth.login.emailLabel'),
          onChangeValue: onEmailChange,
          placeholder: t('auth.login.emailPlaceholder'),
          value: values.email
        },
        {
          helperText:
            errors.password === undefined ? undefined : t(errors.password),
          id: 'password',
          isError: errors.password !== undefined,
          kind: AuthFieldKindEnum.PASSWORD,
          label: t('auth.login.passwordLabel'),
          onChangeValue: onPasswordChange,
          placeholder: t('auth.login.passwordPlaceholder'),
          value: values.password
        }
      ]}
      hidePasswordLabel={t('auth.login.hidePassword')}
      isSubmitting={isSubmitting}
      onSubmit={onSubmit}
      showPasswordLabel={t('auth.login.showPassword')}
      submitLabel={t('auth.login.cta')}
      subtitle={t('auth.login.subtitle')}
      title={t('auth.login.title')}
    />
  )
}
