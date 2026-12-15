import { EMPTY_STATE_GLYPH } from '@/components/ui/EmptyState/EmptyState.constant'
import type { IEmptyStateProps } from '@/components/ui/EmptyState/EmptyState.type'
import { StatusMessage } from '@/components/ui/StatusMessage/StatusMessage.component'
import { Text } from '@/components/ui/Text/Text.component'
import { useAppTranslator } from '@/lib/i18n/useAppTranslator.hook'

export const EmptyState = ({ cta, message, title }: IEmptyStateProps) => {
  const { t } = useAppTranslator()

  return (
    <StatusMessage
      illustration={<Text>{EMPTY_STATE_GLYPH}</Text>}
      message={message ?? t({ key: 'components.emptyState.message' })}
      primaryAction={cta}
      title={title ?? t({ key: 'components.emptyState.title' })}
      tone="empty"
    />
  )
}
