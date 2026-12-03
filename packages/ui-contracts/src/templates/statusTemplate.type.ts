import type { ReactNode } from 'react'

import type { IUiAction } from '#src/action.type'
import type { StatusTemplateToneEnum } from '#src/templates/statusTemplate.constant'

export interface IStatusTemplateContract {
  illustration?: ReactNode
  message: string
  primaryAction: IUiAction
  secondaryAction?: IUiAction
  title: string
  tone: StatusTemplateToneEnum
}
