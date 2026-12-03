'use client'

import type { JSX } from 'react'

import { AUTH_TEMPLATE_FIELD_INPUT } from '@/components/templates/AuthTemplate/AuthTemplate.constant'
import { AUTH_TEMPLATE } from '@/components/templates/AuthTemplate/AuthTemplate.style'
import type { AuthTemplatePropsType } from '@/components/templates/AuthTemplate/AuthTemplate.type'
import { useAuthTemplate } from '@/components/templates/AuthTemplate/useAuthTemplate.hook'
import * as ScreenTemplate from '@/components/templates/ScreenTemplate'
import { AuthCard } from '@/components/ui/AuthCard/AuthCard.component'
import { AuthField } from '@/components/ui/AuthField/AuthField.component'
import { Button } from '@/components/ui/Button'
import { Divider } from '@/components/ui/Divider'
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher/LanguageSwitcher.component'
import { SocialAuthButton } from '@/components/ui/SocialAuthButton/SocialAuthButton.component'
import { ThemeToggle } from '@/components/ui/ThemeToggle/ThemeToggle.component'

/**
 * The sign-in screen: the theme and language controls at the top, and the
 * AuthCard centred under them with the form, its submit and an optional
 * sign-in with another provider.
 */
export const AuthTemplate = ({
  brandLabel,
  fields,
  hidePasswordLabel,
  isSubmitting,
  logo,
  onSubmit,
  showPasswordLabel,
  social,
  submitDisabled,
  submitLabel,
  subtitle,
  title
}: AuthTemplatePropsType): JSX.Element => {
  const { onFormSubmit } = useAuthTemplate({ onSubmit })

  return (
    <ScreenTemplate.Root>
      <div className={AUTH_TEMPLATE.CONTROLS}>
        <ThemeToggle />
        <LanguageSwitcher />
      </div>

      <ScreenTemplate.Content>
        <div className={AUTH_TEMPLATE.BODY}>
          <AuthCard
            brandLabel={brandLabel}
            logo={logo}
            subtitle={subtitle}
            title={title}
          >
            <form className={AUTH_TEMPLATE.FORM} onSubmit={onFormSubmit}>
              {fields.map((field) => (
                <AuthField
                  autoComplete={
                    AUTH_TEMPLATE_FIELD_INPUT[field.kind].autoComplete
                  }
                  helperText={field.helperText}
                  hidePasswordLabel={hidePasswordLabel}
                  id={field.id}
                  isError={field.isError}
                  isPassword={
                    AUTH_TEMPLATE_FIELD_INPUT[field.kind].isPassword
                  }
                  key={field.id}
                  label={field.label}
                  onChange={(event) =>
                    field.onChangeValue(event.target.value)
                  }
                  placeholder={field.placeholder}
                  showPasswordLabel={showPasswordLabel}
                  type={AUTH_TEMPLATE_FIELD_INPUT[field.kind].type}
                  value={field.value}
                />
              ))}

              <Button
                disabled={submitDisabled}
                fullWidth
                isLoading={isSubmitting}
                type="submit"
              >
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
                  isLoading={social.isSubmitting}
                  label={social.label}
                  loadingLabel={social.loadingLabel}
                  onClick={social.onPress}
                />
              </>
            )}
          </AuthCard>
        </div>
      </ScreenTemplate.Content>
    </ScreenTemplate.Root>
  )
}
