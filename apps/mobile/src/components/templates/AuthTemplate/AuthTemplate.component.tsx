import { View } from 'react-native'

import { AUTH_TEMPLATE_STYLES as styles } from '@/components/templates/AuthTemplate/AuthTemplate.style'
import type { IAuthTemplateProps } from '@/components/templates/AuthTemplate/AuthTemplate.type'
import { AuthField } from '@/components/ui/AuthField/AuthField.component'
import { AuthShell } from '@/components/ui/AuthShell/AuthShell.component'
import { Button } from '@/components/ui/Button/Button.component'
import { Divider } from '@/components/ui/Divider/Divider.component'
import { SocialAuthButton } from '@/components/ui/SocialAuthButton/SocialAuthButton.component'

export const AuthTemplate = ({
  brandLabel,
  fields,
  hidePasswordLabel,
  isSubmitting,
  logo,
  onSubmit,
  showPasswordLabel,
  social,
  submitLabel,
  subtitle,
  title
}: IAuthTemplateProps) => (
  <AuthShell
    brandLabel={brandLabel}
    logo={logo}
    subtitle={subtitle}
    title={title}
  >
    <View style={styles.form}>
      {fields.map((field) => (
        <AuthField
          autoCapitalize={field.autoCapitalize}
          autoComplete={field.autoComplete}
          helperText={field.helperText}
          hidePasswordLabel={hidePasswordLabel}
          isError={field.isError}
          isPassword={field.isPassword}
          key={field.id}
          keyboardType={field.keyboardType}
          label={field.label}
          onChangeText={field.onChangeText}
          placeholder={field.placeholder}
          showPasswordLabel={showPasswordLabel}
          value={field.value}
        />
      ))}

      <View style={styles.submit}>
        <Button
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
        <Divider label={social.dividerLabel} style={styles.divider} />
        <SocialAuthButton
          isLoading={social.isLoading}
          label={social.label}
          onPress={social.onPress}
        />
      </>
    )}
  </AuthShell>
)
