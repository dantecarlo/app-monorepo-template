'use client'

import type { JSX } from 'react'

import { AUTH_TEMPLATE } from '@/components/templates/AuthTemplate/AuthTemplate.style'
import type { IAuthTemplateProps } from '@/components/templates/AuthTemplate/AuthTemplate.type'
import { AuthField } from '@/components/ui/AuthField/AuthField.component'
import { AuthShell } from '@/components/ui/AuthShell/AuthShell.component'
import { Button } from '@/components/ui/Button'
import { Divider } from '@/components/ui/Divider'
import { SocialAuthButton } from '@/components/ui/SocialAuthButton/SocialAuthButton.component'

export const AuthTemplate = ({
  brandLabel,
  fields,
  hidePasswordLabel,
  logo,
  onSubmit,
  showPasswordLabel,
  social,
  submitDisabled,
  submitLabel,
  subtitle,
  title
}: IAuthTemplateProps): JSX.Element => (
  <AuthShell
    brandLabel={brandLabel}
    logo={logo}
    subtitle={subtitle}
    title={title}
  >
    <form className={AUTH_TEMPLATE.FORM} onSubmit={onSubmit}>
      {fields.map((field) => (
        <AuthField
          autoComplete={field.autoComplete}
          helperText={field.helperText}
          hidePasswordLabel={hidePasswordLabel}
          id={field.id}
          isError={field.isError}
          isPassword={field.isPassword}
          key={field.id}
          label={field.label}
          onChange={field.onChange}
          placeholder={field.placeholder}
          showPasswordLabel={showPasswordLabel}
          type={field.type}
          value={field.value}
        />
      ))}

      <Button disabled={submitDisabled} fullWidth type="submit">
        {submitLabel}
      </Button>
    </form>

    {social === undefined ? null : (
      <>
        <Divider
          className={AUTH_TEMPLATE.DIVIDER}
          label={social.dividerLabel}
        />
        <SocialAuthButton
          label={social.label}
          loadingLabel={social.loadingLabel}
          onClick={social.onPress}
        />
      </>
    )}
  </AuthShell>
)
