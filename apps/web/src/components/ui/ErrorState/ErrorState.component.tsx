'use client'

import type { JSX } from 'react'

import { Button } from '@/components/ui/Button/Button.component'
import type { IErrorStateProps } from '@/components/ui/ErrorState/ErrorState.type'
import { ErrorStateIcon } from '@/components/ui/ErrorState/ErrorStateIcon.component'
import { StatusMessage } from '@/components/ui/StatusMessage/StatusMessage.component'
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
          <Button onClick={handleRetry} size="sm" variant="secondary">
            {t({ key: 'components.errorState.retry' })}
          </Button>
        ) : undefined
      }
      title={resolvedTitle}
      tone="error"
    />
  )
}
