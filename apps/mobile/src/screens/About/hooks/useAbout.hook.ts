import type { IInfoTemplateContract } from '@app/ui-contracts'
import { InfoSectionKindEnum } from '@app/ui-contracts'

import { useAppTranslator } from '@/lib/i18n/useAppTranslator.hook'
import { ABOUT_SECTION_ID } from '@/screens/About/About.constant'

/**
 * The About screen's props for the info template, in the user's language.
 * The app has no router module yet, so it offers no way back and no links.
 */
export const useAbout = (): IInfoTemplateContract => {
  const { locale, t } = useAppTranslator()

  return {
    backLabel: t('about.back'),
    footer: { meta: t('about.footerMeta') },
    hero: {
      description: t('about.heroDescription'),
      title: t('app.name')
    },
    sections: [
      {
        id: ABOUT_SECTION_ID.APP,
        kind: InfoSectionKindEnum.ROWS,
        rows: [
          { label: t('about.nameLabel'), value: t('app.name') },
          { label: t('about.languageLabel'), value: locale }
        ],
        title: t('about.appSection')
      },
      {
        id: ABOUT_SECTION_ID.INSIDE,
        items: [
          t('about.insideWeb'),
          t('about.insideMobile'),
          t('about.insideContract')
        ],
        kind: InfoSectionKindEnum.BULLETS,
        title: t('about.insideSection')
      }
    ],
    title: t('about.title')
  }
}
