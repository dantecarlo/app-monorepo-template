import type { ReactNode } from 'react'

import type { DataStateType } from '#src/dataState.type'

// How ScreenTemplate's Content holds its children: a region that scrolls,
// or one that stays put (a form, a status).
export enum ScreenContentVariantEnum {
  SCROLL = 'scroll',
  STATIC = 'static'
}

// Where ScreenTemplate's Footer sits: docked under the content, above the
// keyboard on mobile, or floating over the content, which leaves room for it.
export enum ScreenFooterVariantEnum {
  DOCKED = 'docked',
  FLOATING = 'floating'
}

// The parts of the base template every screen renders (decision 0004). Each
// app implements them; a prop only one platform has is added by that app.

export interface IScreenTemplateRootContract {
  children: ReactNode
  safeArea?: boolean
}

export interface IScreenTemplateHeaderContract {
  actionLabel?: string
  backLabel: string
  onAction?: () => void
  onBack?: () => void
  title: string
}

export interface IScreenTemplateContentContract {
  children: ReactNode
  variant?: ScreenContentVariantEnum
}

export interface IScreenTemplateListContract<TItem> {
  /** What stays above the items, whatever their state: a search box. */
  header?: ReactNode
  items: TItem[]
  keyOf: (item: TItem) => string
  renderItem: (item: TItem) => ReactNode
  state: DataStateType
}

export interface IScreenTemplateFooterContract {
  children: ReactNode
  variant?: ScreenFooterVariantEnum
}
