import { Button } from '@/components/ui/Button/Button.component'
import { ERROR_STATE_GLYPH } from '@/components/ui/ErrorState/ErrorState.constant'
import type { IErrorStateProps } from '@/components/ui/ErrorState/ErrorState.type'
import { StatusMessage } from '@/components/ui/StatusMessage/StatusMessage.component'
import { Text } from '@/components/ui/Text/Text.component'
import { useAppTranslator } from '@/lib/i18n/useAppTranslator.hook'

export const ErrorState = ({
  code,
  message,
  onRetry,
  resetErrorBoundary,
  title
}: IErrorStateProps) => {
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
      illustration={<Text>{ERROR_STATE_GLYPH}</Text>}
      message={resolvedMessage}
      primaryAction={
        handleRetry !== undefined ? (
          <Button onPress={handleRetry} size="sm" variant="secondary">
            {t({ key: 'components.errorState.retry' })}
          </Button>
        ) : undefined
      }
      title={resolvedTitle}
      tone="error"
    />
  )
}
