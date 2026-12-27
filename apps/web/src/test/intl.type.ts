import type { ILocaleResources, SupportedLanguageType } from '@app/i18n'
import type { ReactElement } from 'react'

import type { AppMessagesType } from '@/lib/i18n/AppI18nProvider.type'

/** Some of a catalog's messages, at their paths. */
export type CopyType<TShape> = {
  [TName in keyof TShape]?: TShape[TName] extends string
    ? string
    : CopyType<TShape[TName]>
}

export interface IWithCopyParams {
  copy: CopyType<AppMessagesType>
  locale?: SupportedLanguageType
}

export interface IRenderWithIntlParams {
  locale?: SupportedLanguageType
  /** The catalog to read the copy from: the locale's own one by default. */
  messages?: AppMessagesType
  ui: ReactElement
}

export interface IMergeCopyParams {
  base: Record<string, unknown>
  copy: Record<string, unknown>
}

// What the test of renderWithIntl reads: the catalog of a language, the
// record of the text each sample shows, a DOM node as the walk reads it, and
// a sample to render.
export type CatalogType = ILocaleResources['translation']

export type RecordType = Record<
  SupportedLanguageType,
  Record<string, string[]>
>

// The part of a DOM node the walk reads.
export interface IDomNode {
  childNodes: ArrayLike<IDomNode>
  getAttribute?: (name: string) => string | null
  nodeName: string
  textContent: string | null
}

export interface ISample {
  name: string
  render: () => Promise<ReactElement>
}
