import type { ReactNode } from 'react'

export interface IInfoTemplateRow {
  label: string
  value: string
}

export interface IInfoTemplateSection {
  /** The section's key in the list. */
  id: string
  rows: IInfoTemplateRow[]
  title: string
}

export interface IInfoTemplateProps {
  backLabel: string
  /** The link section, after the others: the screen's own links block. */
  links?: ReactNode
  onBack?: () => void
  sections: IInfoTemplateSection[]
  title: string
}
