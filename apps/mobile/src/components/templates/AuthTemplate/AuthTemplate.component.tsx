import { View } from 'react-native'

import { AUTH_TEMPLATE_FIELD_INPUT } from '@/components/templates/AuthTemplate/AuthTemplate.constant'
import { AUTH_TEMPLATE_STYLES as styles } from '@/components/templates/AuthTemplate/AuthTemplate.style'
import type { AuthTemplatePropsType } from '@/components/templates/AuthTemplate/AuthTemplate.type'
import * as ScreenTemplate from '@/components/templates/ScreenTemplate'
import { AuthCard } from '@/components/ui/AuthCard/AuthCard.component'
import { AuthField } from '@/components/ui/AuthField/AuthField.component'
import { Button } from '@/components/ui/Button/Button.component'
import { Divider } from '@/components/ui/Divider/Divider.component'
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher/LanguageSwitcher.component'
import { SocialAuthButton } from '@/components/ui/SocialAuthButton/SocialAuthButton.component'
import { ThemeToggle } from '@/components/ui/ThemeToggle/ThemeToggle.component'

/**
 * The sign-in screen: the theme and language controls at the top, and the
 * AuthCard centred under them with the form, its submit and an optional
 * sign-in with another provider, kept above the keyboard while it is open.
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
}: AuthTemplatePropsType) => (
  <ScreenTemplate.Root avoidKeyboard safeArea>
    <View style={styles.controls}>
      <ThemeToggle />
      <LanguageSwitcher />
    </View>

    <ScreenTemplate.Content>
      <View style={styles.body}>
        <AuthCard
          brandLabel={brandLabel}
          logo={logo}
          subtitle={subtitle}
          title={title}
        >
          <View style={styles.form}>
            {fields.map((field) => (
              <AuthField
                autoCapitalize={
                  AUTH_TEMPLATE_FIELD_INPUT[field.kind].autoCapitalize
                }
                autoComplete={
                  AUTH_TEMPLATE_FIELD_INPUT[field.kind].autoComplete
                }
                helperText={field.helperText}
                hidePasswordLabel={hidePasswordLabel}
                isError={field.isError}
                isPassword={
                  AUTH_TEMPLATE_FIELD_INPUT[field.kind].isPassword
                }
                key={field.id}
                keyboardType={
                  AUTH_TEMPLATE_FIELD_INPUT[field.kind].keyboardType
                }
                label={field.label}
                onChangeText={field.onChangeValue}
                placeholder={field.placeholder}
                showPasswordLabel={showPasswordLabel}
                value={field.value}
              />
            ))}

            <View style={styles.submit}>
              <Button
                disabled={submitDisabled}
                fullWidth
                isLoading={isSubmitting}
                onPress={onSubmit}
                variant="primary"
              >
                {submitLabel}
              </Button>
            </View>
          </View>

          {social === undefined ? null : (
            <>
              <Divider
                label={social.dividerLabel}
                style={styles.divider}
              />
              <SocialAuthButton
                isLoading={social.isSubmitting}
                label={social.label}
                loadingLabel={social.loadingLabel}
                onPress={social.onPress}
              />
            </>
          )}
        </AuthCard>
      </View>
    </ScreenTemplate.Content>
  </ScreenTemplate.Root>
)
