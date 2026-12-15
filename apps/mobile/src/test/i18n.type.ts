import type { ILocaleResources, SupportedLanguageType } from '@app/i18n'
import type { ReactElement } from 'react'

export interface IRenderWithI18nParams {
  language?: SupportedLanguageType
  /** The catalog to read the copy from: the language's own one by default. */
  messages?: ILocaleResources['translation']
  ui: ReactElement
}

export type CatalogType = ILocaleResources['translation']

export type RecordType = Record<
  SupportedLanguageType,
  Record<string, string[]>
>

/** The part of a DOM node the walk reads. */
export interface IDomNode {
  childNodes: ArrayLike<IDomNode>
  getAttribute?: (name: string) => string | null
  nodeName: string
  textContent: string | null
}

export interface ISample {
  name: string
  ui: () => ReactElement
}
