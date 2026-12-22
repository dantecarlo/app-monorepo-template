import { OPACITY } from '@app/tokens'
import { ActivityIndicator, Pressable } from 'react-native'

import { GoogleGlyph } from '@/components/ui/SocialAuthButton/GoogleGlyph.component'
import {
  SOCIAL_AUTH_GLYPH_SIZE,
  socialAuthStyles
} from '@/components/ui/SocialAuthButton/SocialAuthButton.style'
import type { ISocialAuthButtonProps } from '@/components/ui/SocialAuthButton/SocialAuthButton.type'
import { Text } from '@/components/ui/Text/Text.component'
import { useThemedStyles } from '@/lib/theme/useThemedStyles.hook'
import { useThemeTokens } from '@/lib/theme/useThemeTokens.hook'

/** Glass Google social-auth pill button. */
export const SocialAuthButton = ({
  disabled,
  isLoading = false,
  label,
  loadingLabel,
  onPress
}: ISocialAuthButtonProps) => {
  const { colors: palette } = useThemeTokens()
  const styles = useThemedStyles({ styles: socialAuthStyles })

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled ?? isLoading }}
      disabled={disabled ?? isLoading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        pressed && { opacity: OPACITY.pressed }
      ]}
    >
      {isLoading ? (
        <ActivityIndicator color={palette.text.secondary} />
      ) : (
        <GoogleGlyph size={SOCIAL_AUTH_GLYPH_SIZE} />
      )}
      <Text style={styles.label}>{isLoading ? loadingLabel : label}</Text>
    </Pressable>
  )
}
