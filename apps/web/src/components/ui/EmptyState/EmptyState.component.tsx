'use client'

import type { JSX } from 'react'

import type { IEmptyStateProps } from '@/components/ui/EmptyState/EmptyState.type'
import { EmptyStateIcon } from '@/components/ui/EmptyState/EmptyStateIcon.component'
import { StatusMessage } from '@/components/ui/StatusMessage/StatusMessage.component'
import { STATUS_MESSAGE_TONE } from '@/components/ui/StatusMessage/StatusMessage.constant'
import { useAppTranslator } from '@/lib/i18n/useAppTranslator.hook'

export const EmptyState = ({
  cta,
  message,
  title
}: IEmptyStateProps): JSX.Element => {
  const { t } = useAppTranslator()

  return (
    <StatusMessage
      illustration={<EmptyStateIcon />}
      message={message ?? t({ key: 'components.emptyState.message' })}
      primaryAction={cta}
      title={title ?? t({ key: 'components.emptyState.title' })}
      tone={STATUS_MESSAGE_TONE.EMPTY}
    />
  )
}
