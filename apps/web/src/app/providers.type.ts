import type { IAuthGateway } from '@app/core'
import type { SupportedLanguageType } from '@app/i18n'

import type { AppMessagesType } from '@/lib/i18n/AppI18nProvider.type'

export interface IProvidersProps {
  children: React.ReactNode
  gateway: IAuthGateway
  /** The active locale, which the request config resolved on the server. */
  locale: SupportedLanguageType
  /** The catalog of that locale. */
  messages: AppMessagesType
}
