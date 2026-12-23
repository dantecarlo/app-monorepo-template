import type { ReactNode } from 'react'

import type { STATUS_MESSAGE_TONE } from '@/components/ui/StatusMessage/StatusMessage.constant'

export type StatusMessageToneType =
  (typeof STATUS_MESSAGE_TONE)[keyof typeof STATUS_MESSAGE_TONE]

export interface IStatusMessageProps {
  illustration?: ReactNode
  message?: string
  primaryAction?: ReactNode
  secondaryAction?: ReactNode
  title: string
  tone: StatusMessageToneType
}
