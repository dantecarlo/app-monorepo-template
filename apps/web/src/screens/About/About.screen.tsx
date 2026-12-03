'use client'

import { InfoTemplate } from '@/components/templates/InfoTemplate'
import { useAppTranslator } from '@/lib/i18n/useAppTranslator.hook'
import { useAppRouter } from '@/lib/routing'
import {
  ABOUT_APP_SECTION_ID,
  ABOUT_HOME_PATH
} from '@/screens/About/About.constant'
import { AboutLinks } from '@/screens/About/components/AboutLinks'

export const AboutScreen = () => {
  const { locale, t } = useAppTranslator()
  const router = useAppRouter()
  const goHome = () => router.push(ABOUT_HOME_PATH)

  return (
    <InfoTemplate
      backLabel={t('about.back')}
      links={
        <AboutLinks
          homeLabel={t('about.homeLink')}
          onHome={goHome}
          title={t('about.linksSection')}
        />
      }
      onBack={goHome}
      sections={[
        {
          id: ABOUT_APP_SECTION_ID,
          rows: [
            { label: t('about.nameLabel'), value: t('app.name') },
            { label: t('about.languageLabel'), value: locale }
          ],
          title: t('about.appSection')
        }
      ]}
      title={t('about.title')}
    />
  )
}
