import type { JSX } from 'react'

import { STATUS_MESSAGE_ALERT_TONE } from '@/components/ui/StatusMessage/StatusMessage.constant'
import { statusMessageVariants } from '@/components/ui/StatusMessage/StatusMessage.style'
import type { IStatusMessageProps } from '@/components/ui/StatusMessage/StatusMessage.type'

export const StatusMessage = ({
  illustration,
  message,
  primaryAction,
  secondaryAction,
  title,
  tone
}: IStatusMessageProps): JSX.Element => {
  const slots = statusMessageVariants({ tone })
  const isAlert = tone === STATUS_MESSAGE_ALERT_TONE
  const hasActions =
    primaryAction !== undefined || secondaryAction !== undefined

  return (
    <div
      aria-live={isAlert ? 'assertive' : undefined}
      className={slots.container()}
      role={isAlert ? 'alert' : undefined}
    >
      {illustration === undefined ? null : (
        <div className={slots.illustration()}>{illustration}</div>
      )}
      <h2 className={slots.title()}>{title}</h2>
      {message !== undefined && (
        <p className={slots.message()}>{message}</p>
      )}
      {hasActions ? (
        <div className={slots.actions()}>
          {primaryAction}
          {secondaryAction}
        </div>
      ) : null}
    </div>
  )
}
