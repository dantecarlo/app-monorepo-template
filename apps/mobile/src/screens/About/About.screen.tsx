import { InfoTemplate } from '@/components/templates/InfoTemplate'
import { useAppTranslator } from '@/lib/i18n/useAppTranslator.hook'
import { ABOUT_APP_SECTION_ID } from '@/screens/About/About.constant'

export const AboutScreen = () => {
  const { locale, t } = useAppTranslator()

  return (
    <InfoTemplate
      backLabel={t('about.back')}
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
