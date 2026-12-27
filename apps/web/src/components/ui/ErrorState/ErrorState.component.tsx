'use client'

import type { JSX } from 'react'

import { Button } from '@/components/ui/Button/Button.component'
import {
  BUTTON_SIZE,
  BUTTON_VARIANT
} from '@/components/ui/Button/Button.constant'
import type { IErrorStateProps } from '@/components/ui/ErrorState/ErrorState.type'
import { ErrorStateIcon } from '@/components/ui/ErrorState/ErrorStateIcon.component'
import { StatusMessage } from '@/components/ui/StatusMessage/StatusMessage.component'
import { STATUS_MESSAGE_TONE } from '@/components/ui/StatusMessage/StatusMessage.constant'
import { useAppTranslator } from '@/lib/i18n/useAppTranslator.hook'

export const ErrorState = ({
  code,
  message,
  onRetry,
  resetErrorBoundary,
  title
}: IErrorStateProps): JSX.Element => {
  const { t } = useAppTranslator()

  const resolvedTitle =
    title ??
    (code !== undefined
      ? t({ key: `components.errorState.byCode.${code}.title` })
      : t({ key: 'components.errorState.title' }))
  const resolvedMessage =
    message ??
    (code !== undefined
      ? t({ key: `components.errorState.byCode.${code}.message` })
      : t({ key: 'components.errorState.message' }))

  const handleRetry = onRetry ?? resetErrorBoundary

  return (
    <StatusMessage
      illustration={<ErrorStateIcon />}
      message={resolvedMessage}
      primaryAction={
        handleRetry !== undefined ? (
          <Button
            onClick={handleRetry}
            size={BUTTON_SIZE.SM}
            variant={BUTTON_VARIANT.SECONDARY}
          >
            {t({ key: 'components.errorState.retry' })}
          </Button>
        ) : undefined
      }
      title={resolvedTitle}
      tone={STATUS_MESSAGE_TONE.ERROR}
    />
  )
}
