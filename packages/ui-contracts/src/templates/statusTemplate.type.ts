import type { ReactNode } from 'react'

import type { IUiAction } from '#src/action.type'

// A success closes a flow, an info tells and moves on, a wall blocks the
// app with no way back.
export enum StatusTemplateToneEnum {
  INFO = 'info',
  SUCCESS = 'success',
  WALL = 'wall'
}

export interface IStatusTemplateContract {
  illustration?: ReactNode
  message: string
  primaryAction: IUiAction
  secondaryAction?: IUiAction
  title: string
  tone: StatusTemplateToneEnum
}
