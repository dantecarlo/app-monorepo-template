'use client'

import { AuthFieldKindEnum } from '@app/ui-contracts'
import type { JSX } from 'react'

import { AuthTemplate } from '@/components/templates/AuthTemplate'
import { useAppTranslator } from '@/lib/i18n/useAppTranslator.hook'
import { useLoginForm } from '@/screens/Login/hooks/useLoginForm.hook'
import { LOGIN_FIELD_ID } from '@/screens/Login/Login.constant'

export const LoginScreen = (): JSX.Element => {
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
          id: LOGIN_FIELD_ID.EMAIL,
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
          id: LOGIN_FIELD_ID.PASSWORD,
          isError: errors.password !== undefined,
          kind: AuthFieldKindEnum.PASSWORD,
          label: t('auth.login.passwordLabel'),
          onChangeValue: onPasswordChange,
          placeholder: t('auth.login.passwordPlaceholder'),
          value: values.password
        }
      ]}
      hidePasswordLabel={t('auth.login.hidePassword')}
      onSubmit={onSubmit}
      showPasswordLabel={t('auth.login.showPassword')}
      social={{
        dividerLabel: t('auth.login.dividerOr'),
        label: t('auth.login.googleCta'),
        loadingLabel: t('auth.login.googleLoading')
      }}
      submitDisabled={isSubmitting}
      submitLabel={
        isSubmitting ? t('auth.login.submitting') : t('auth.login.cta')
      }
      subtitle={t('auth.login.subtitle')}
      title={t('auth.login.title')}
    />
  )
}
