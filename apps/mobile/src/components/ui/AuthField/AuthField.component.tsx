import { Pressable, TextInput, View } from 'react-native'

import { AUTH_FIELD_ICON_SIZE } from '@/components/ui/AuthField/AuthField.constant'
import { authFieldStyles } from '@/components/ui/AuthField/AuthField.style'
import type { IAuthFieldProps } from '@/components/ui/AuthField/AuthField.type'
import { useAuthField } from '@/components/ui/AuthField/useAuthField.hook'
import { Icon } from '@/components/ui/Icon/Icon.component'
import { ICON_NAME } from '@/components/ui/Icon/Icon.constant'
import { Text } from '@/components/ui/Text/Text.component'
import { useThemedStyles } from '@/lib/theme/useThemedStyles.hook'
import { useThemeTokens } from '@/lib/theme/useThemeTokens.hook'

/**
 * Glass labeled TextInput. Password reveal toggle is i18n-decoupled via props.
 * The masking and the focus handlers are always the ones the hook resolves, so
 * a password stays masked whatever props a caller hands it.
 */
export const AuthField = ({
  autoCapitalize,
  autoComplete,
  helperText,
  hidePasswordLabel,
  isError = false,
  isPassword = false,
  keyboardType,
  label,
  onChangeText,
  placeholder,
  showPasswordLabel,
  value
}: IAuthFieldProps) => {
  const { colors: palette } = useThemeTokens()
  const styles = useThemedStyles({ styles: authFieldStyles })

  const {
    onBlur,
    onFocus,
    onTogglePassword,
    secureEntry,
    showPassword,
    wrapperStyle
  } = useAuthField({ isError, isPassword })

  return (
    <View style={styles.root}>
      {label !== undefined && <Text style={styles.label}>{label}</Text>}
      <View style={wrapperStyle}>
        <TextInput
          accessibilityLabel={label}
          autoCapitalize={autoCapitalize}
          autoComplete={autoComplete}
          keyboardType={keyboardType}
          onBlur={onBlur}
          onChangeText={onChangeText}
          onFocus={onFocus}
          placeholder={placeholder}
          placeholderTextColor={palette.text.disabled}
          secureTextEntry={secureEntry}
          style={styles.input}
          value={value}
        />
        {isPassword === true && (
          <Pressable
            accessibilityLabel={
              showPassword ? hidePasswordLabel : showPasswordLabel
            }
            accessibilityRole="button"
            onPress={onTogglePassword}
            style={styles.revealButton}
          >
            <Icon
              color={palette.text.secondary}
              decorative
              name={showPassword ? ICON_NAME.EYE_OFF : ICON_NAME.EYE}
              size={AUTH_FIELD_ICON_SIZE}
            />
          </Pressable>
        )}
      </View>
      {helperText !== undefined && (
        <Text style={isError ? styles.errorText : styles.helperText}>
          {helperText}
        </Text>
      )}
    </View>
  )
}
