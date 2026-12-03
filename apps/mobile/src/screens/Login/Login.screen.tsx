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
          autoCapitalize: 'none',
          autoComplete: 'email',
          helperText:
            errors.email === undefined ? undefined : t(errors.email),
          id: 'email',
          isError: errors.email !== undefined,
          keyboardType: 'email-address',
          label: t('auth.login.emailLabel'),
          onChangeText: onEmailChange,
          placeholder: t('auth.login.emailPlaceholder'),
          value: values.email
        },
        {
          autoComplete: 'password',
          helperText:
            errors.password === undefined ? undefined : t(errors.password),
          id: 'password',
          isError: errors.password !== undefined,
          isPassword: true,
          label: t('auth.login.passwordLabel'),
          onChangeText: onPasswordChange,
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
