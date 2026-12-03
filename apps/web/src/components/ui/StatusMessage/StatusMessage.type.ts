import type { ReactNode } from 'react'

import type { StatusMessageToneType } from '@/components/ui/StatusMessage/StatusMessage.constant'

export interface IStatusMessageProps {
  illustration?: ReactNode
  message?: string
  primaryAction?: ReactNode
  secondaryAction?: ReactNode
  title: string
  tone: StatusMessageToneType
}
