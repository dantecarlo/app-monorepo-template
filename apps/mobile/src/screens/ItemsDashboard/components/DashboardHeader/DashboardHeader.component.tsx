import { COLORS } from '@app/tokens'
import { View } from 'react-native'

import { AccentGradient } from '@/components/ui/AccentGradient'
import { Text } from '@/components/ui/Text'
import { TEXT_VARIANT } from '@/components/ui/Text/Text.constant'
import { useAppTranslator } from '@/lib/i18n/useAppTranslator.hook'
import { dashboardHeaderStyles as styles } from '@/screens/ItemsDashboard/components/DashboardHeader/DashboardHeader.style'

export const DashboardHeader = () => {
  const { t } = useAppTranslator()
  const appName = t({ key: 'app.name' })

  return (
    <View style={styles.root}>
      <View style={styles.wordmark}>
        <AccentGradient accessibilityLabel={appName} style={styles.badge}>
          <Text style={[{ color: COLORS.accentInk }, styles.badgeText]}>
            {appName.charAt(0)}
          </Text>
        </AccentGradient>
        <View>
          <Text variant={TEXT_VARIANT.CAPTION}>
            {t({ key: 'items.dashboard.welcomeBack' })}
          </Text>
          <Text variant={TEXT_VARIANT.TITLE}>
            {t({ key: 'items.dashboard.title' })}
          </Text>
        </View>
      </View>
    </View>
  )
}
