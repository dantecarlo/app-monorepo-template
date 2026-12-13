'use client'

import type { IAuthGateway } from '@app/core'
import type { SupportedLanguageType } from '@app/i18n'
import { useState } from 'react'

import { Toast } from '@/components/Toast'
import { AppI18nProvider } from '@/lib/i18n/AppI18nProvider.provider'
import type { AppMessagesType } from '@/lib/i18n/AppI18nProvider.type'
import { useDocumentLanguage } from '@/lib/i18n/useDocumentLanguage.hook'
import { observability } from '@/lib/observability/observability.adapter'
import { toCaptureError } from '@/lib/observability/toCaptureError.helper'
import type { AppQueryClientType } from '@/lib/query/appQueryClient.type'
import { AppQueryProvider } from '@/lib/query/AppQueryProvider.provider'
import { createQueryClient } from '@/lib/query/createQueryClient.helper'
import { AuthProvider } from '@/providers/AuthProvider'
import { selectAddToast, useToastStore } from '@/stores/toast.store'

const browserQueryClient: { current: AppQueryClientType | undefined } = {
  current: undefined
}

const getQueryClient = (): AppQueryClientType => {
  const onCaptureError = toCaptureError({ observability })
  if (typeof window === 'undefined') {
    return createQueryClient({ onCaptureError })
  }
  browserQueryClient.current ??= createQueryClient({ onCaptureError })
  return browserQueryClient.current
}

export interface IProvidersProps {
  children: React.ReactNode
  gateway: IAuthGateway
  /** The active locale, which the request config resolved on the server. */
  locale: SupportedLanguageType
  /** The catalog of that locale. */
  messages: AppMessagesType
}

export const Providers = ({
  children,
  gateway,
  locale,
  messages
}: IProvidersProps): React.JSX.Element => {
  const [queryClient] = useState(() => getQueryClient())
  const addToast = useToastStore(selectAddToast)
  useDocumentLanguage({ locale })

  return (
    <AppI18nProvider locale={locale} messages={messages}>
      <AppQueryProvider client={queryClient} notify={addToast}>
        <AuthProvider gateway={gateway}>{children}</AuthProvider>
        <Toast />
      </AppQueryProvider>
    </AppI18nProvider>
  )
}
