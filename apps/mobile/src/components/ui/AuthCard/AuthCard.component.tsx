import { View } from 'react-native'

import { AUTH_CARD_LOGO_SIZE } from '@/components/ui/AuthCard/AuthCard.constant'
import { AUTH_CARD_STYLES } from '@/components/ui/AuthCard/AuthCard.style'
import type { IAuthCardProps } from '@/components/ui/AuthCard/AuthCard.type'
import { GlassCard } from '@/components/ui/GlassCard/GlassCard.component'
import { Logo } from '@/components/ui/Logo/Logo.component'
import { Text } from '@/components/ui/Text/Text.component'
import { useThemedStyles } from '@/lib/theme/useThemedStyles.hook'

/**
 * The look of a sign-in screen: the project name and gradient brand mark, a
 * title and subtitle, and the glass card that holds the form. The `logo` slot
 * overrides the default brandLabel-driven Logo when a project supplies a
 * custom mark. AuthTemplate positions it on the screen.
 */
export const AuthCard = ({
  brandLabel,
  children,
  logo,
  subtitle,
  title
}: IAuthCardProps) => {
  const styles = useThemedStyles({ styles: AUTH_CARD_STYLES })

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        {logo ?? (
          <Logo brandLabel={brandLabel} size={AUTH_CARD_LOGO_SIZE} />
        )}

        <Text style={styles.brandLabel}>{brandLabel}</Text>
        <Text accessibilityRole="header" style={styles.title}>
          {title}
        </Text>
        {subtitle !== undefined && (
          <Text style={styles.subtitle}>{subtitle}</Text>
        )}
      </View>

      <GlassCard style={styles.form}>{children}</GlassCard>
    </View>
  )
}
