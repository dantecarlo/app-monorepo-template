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
    backLabel: t({ key: 'about.back' }),
    footer: { meta: t({ key: 'about.footerMeta' }) },
    hero: {
      description: t({ key: 'about.heroDescription' }),
      title: t({ key: 'app.name' })
    },
    sections: [
      {
        id: ABOUT_SECTION_ID.APP,
        kind: InfoSectionKindEnum.ROWS,
        rows: [
          {
            label: t({ key: 'about.nameLabel' }),
            value: t({ key: 'app.name' })
          },
          { label: t({ key: 'about.languageLabel' }), value: locale }
        ],
        title: t({ key: 'about.appSection' })
      },
      {
        id: ABOUT_SECTION_ID.INSIDE,
        items: [
          t({ key: 'about.insideWeb' }),
          t({ key: 'about.insideMobile' }),
          t({ key: 'about.insideContract' })
        ],
        kind: InfoSectionKindEnum.BULLETS,
        title: t({ key: 'about.insideSection' })
      }
    ],
    title: t({ key: 'about.title' })
  }
}
