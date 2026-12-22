'use client'

import { ICON_NAME } from '@/components/ui/Icon/Icon.constant'
import { IconButton } from '@/components/ui/IconButton'
import { Text } from '@/components/ui/Text'
import {
  TEXT_ELEMENT,
  TEXT_VARIANT
} from '@/components/ui/Text/Text.constant'
import { useAppTranslator } from '@/lib/i18n/useAppTranslator.hook'
import { DASHBOARD_HEADER } from '@/screens/ItemsDashboard/components/DashboardHeader/DashboardHeader.style'

export const DashboardHeader = () => {
  const { t } = useAppTranslator()
  const appName = t({ key: 'app.name' })

  return (
    <header className={DASHBOARD_HEADER.ROOT}>
      <div className={DASHBOARD_HEADER.WORDMARK}>
        <div aria-label={appName} className={DASHBOARD_HEADER.APP_BADGE}>
          {appName.charAt(0)}
        </div>
        <div>
          <p className={DASHBOARD_HEADER.SUBTITLE}>
            {t({ key: 'items.dashboard.welcomeBack' })}
          </p>
          <Text as={TEXT_ELEMENT.P} variant={TEXT_VARIANT.TITLE}>
            {t({ key: 'items.dashboard.title' })}
          </Text>
        </div>
      </div>
      <IconButton
        accessibilityLabel={t({ key: 'items.dashboard.settingsLabel' })}
        name={ICON_NAME.SETTINGS}
      />
    </header>
  )
}
