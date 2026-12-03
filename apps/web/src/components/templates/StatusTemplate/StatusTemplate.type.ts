import type { ReactNode } from 'react'

import type { StatusMessageToneType } from '@/components/ui/StatusMessage/StatusMessage.constant'

export type StatusTemplateToneType = Extract<
  StatusMessageToneType,
  'success' | 'wall'
>

export interface IStatusTemplateAction {
  label: string
  onPress: () => void
}

export interface IStatusTemplateProps {
  illustration?: ReactNode
  message: string
  primaryAction: IStatusTemplateAction
  secondaryAction?: IStatusTemplateAction
  title: string
  /** A success closes a flow; a wall blocks the app, with no way back. */
  tone: StatusTemplateToneType
}
