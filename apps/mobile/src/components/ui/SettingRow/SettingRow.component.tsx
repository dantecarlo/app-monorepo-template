import { OPACITY } from '@app/tokens'
import { Pressable, View } from 'react-native'

import { Icon } from '@/components/ui/Icon/Icon.component'
import { ICON_NAME } from '@/components/ui/Icon/Icon.constant'
import {
  SETTING_ROW_CHEVRON_SIZE,
  settingRowStyles
} from '@/components/ui/SettingRow/SettingRow.style'
import type { ISettingRowProps } from '@/components/ui/SettingRow/SettingRow.type'
import { Text } from '@/components/ui/Text/Text.component'
import { useThemedStyles } from '@/lib/theme/useThemedStyles.hook'

/**
 * Settings list row: leading slot + label/subtitle + trailing value/control
 * or chevron when the row is interactive. Pass `control` to override the
 * value/chevron area with a custom element (e.g. Toggle, StatusBadge).
 */
export const SettingRow = ({
  control,
  isFirst = false,
  label,
  leading,
  onPress,
  subtitle,
  value
}: ISettingRowProps) => {
  const styles = useThemedStyles({ styles: settingRowStyles })

  const containerStyle = [
    styles.container,
    isFirst ? undefined : styles.divider
  ]

  const trailing = (() => {
    if (control !== undefined) return control
    if (value !== undefined)
      return <Text style={styles.value}>{value}</Text>
    if (onPress !== undefined)
      return (
        <Icon
          color={styles.value.color}
          decorative
          name={ICON_NAME.CHEVRON_RIGHT}
          size={SETTING_ROW_CHEVRON_SIZE}
        />
      )
    return null
  })()

  const inner = (
    <>
      {leading !== undefined && (
        <View style={styles.leading}>{leading}</View>
      )}
      <View style={styles.textBlock}>
        <Text numberOfLines={1} style={styles.label}>
          {label}
        </Text>
        {subtitle !== undefined && (
          <Text numberOfLines={1} style={styles.subtitle}>
            {subtitle}
          </Text>
        )}
      </View>
      {trailing !== null && (
        <View style={styles.trailing}>{trailing}</View>
      )}
    </>
  )

  if (onPress !== undefined) {
    return (
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [
          ...containerStyle,
          pressed && { opacity: OPACITY.pressed }
        ]}
      >
        {inner}
      </Pressable>
    )
  }

  return <View style={containerStyle}>{inner}</View>
}
