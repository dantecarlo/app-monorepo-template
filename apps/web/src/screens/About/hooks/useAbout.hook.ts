'use client'

import type { IInfoTemplateContract } from '@app/ui-contracts'
import { InfoSectionKindEnum } from '@app/ui-contracts'

import { useAppTranslator } from '@/lib/i18n/useAppTranslator.hook'
import { useAppRouter } from '@/lib/routing'
import {
  ABOUT_HOME_LINK_ID,
  ABOUT_HOME_PATH,
  ABOUT_SECTION_ID
} from '@/screens/About/About.constant'

/** The About screen's props for the info template, in the user's language. */
export const useAbout = (): IInfoTemplateContract => {
  const { locale, t } = useAppTranslator()
  const router = useAppRouter()
  const goHome = () => router.push(ABOUT_HOME_PATH)

  return {
    backLabel: t('about.back'),
    footer: { meta: t('about.footerMeta') },
    hero: {
      description: t('about.heroDescription'),
      title: t('app.name')
    },
    onBack: goHome,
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
      },
      {
        id: ABOUT_SECTION_ID.MORE,
        kind: InfoSectionKindEnum.LINKS,
        links: [
          {
            id: ABOUT_HOME_LINK_ID,
            label: t('about.homeLink'),
            onPress: goHome
          }
        ],
        title: t('about.linksSection')
      }
    ],
    title: t('about.title')
  }
}
