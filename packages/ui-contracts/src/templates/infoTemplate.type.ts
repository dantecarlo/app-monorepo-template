import type { ReactNode } from 'react'

import type { IUiAction } from '#src/action.type'

// The kinds of section an info screen is made of.
export enum InfoSectionKindEnum {
  BULLETS = 'bullets',
  LINKS = 'links',
  ROWS = 'rows',
  TEXT = 'text'
}

export interface IInfoTemplateHeroContract {
  description?: string
  illustration?: ReactNode
  title: string
}

export interface IInfoTemplateRow {
  label: string
  value: string
}

export interface IInfoTemplateLink extends IUiAction {
  id: string
}

interface IInfoTemplateSectionBase {
  /** The section's key in the list. */
  id: string
  title?: string
}

export type InfoTemplateSectionType =
  | (IInfoTemplateSectionBase & {
      body: string
      kind: InfoSectionKindEnum.TEXT
    })
  | (IInfoTemplateSectionBase & {
      items: string[]
      kind: InfoSectionKindEnum.BULLETS
    })
  | (IInfoTemplateSectionBase & {
      kind: InfoSectionKindEnum.LINKS
      links: IInfoTemplateLink[]
    })
  | (IInfoTemplateSectionBase & {
      kind: InfoSectionKindEnum.ROWS
      rows: IInfoTemplateRow[]
    })

export interface IInfoTemplateFooterContract {
  /** A line under the content: a version, a legal note. */
  meta?: string
  primaryAction?: IUiAction
}

export interface IInfoTemplateContract {
  backLabel: string
  footer?: IInfoTemplateFooterContract
  hero?: IInfoTemplateHeroContract
  onBack?: () => void
  sections: InfoTemplateSectionType[]
  title: string
}
