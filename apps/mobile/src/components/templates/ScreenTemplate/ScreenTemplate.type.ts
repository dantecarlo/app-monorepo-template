import type { ReactNode } from 'react'

import type { ScreenSectionStatusEnum } from '@/components/templates/ScreenTemplate/ScreenTemplate.constant'
import type { ErrorStateCodeEnum } from '@/components/ui/ErrorState/ErrorState.constant'
import type { IScreenHeaderProps } from '@/components/ui/ScreenHeader/ScreenHeader.type'

export interface IScreenTemplateRootProps {
  /** Keeps the footer above the keyboard while it is open. */
  avoidKeyboard?: boolean
  children: ReactNode
  safeArea?: boolean
}

export type ScreenTemplateHeaderPropsType = Omit<
  IScreenHeaderProps,
  'elevated'
>

export interface IScreenTemplateContentProps {
  children: ReactNode
  /** Leaves room at the bottom for a nav docked over the content. */
  dockClearance?: boolean
}

export interface IScreenTemplateFooterProps {
  children: ReactNode
}

export type ScreenSectionStateType =
  | {
      code?: ErrorStateCodeEnum
      onRetry?: () => void
      status: ScreenSectionStatusEnum.ERROR
    }
  | {
      message?: string
      status: ScreenSectionStatusEnum.EMPTY
      title?: string
    }
  | { status: ScreenSectionStatusEnum.LOADING }
  | { status: ScreenSectionStatusEnum.READY }

export interface IScreenTemplateSectionProps {
  children: ReactNode
  state: ScreenSectionStateType
}

export interface IScreenTemplateScroll {
  isScrolled: boolean
  setIsScrolled: (isScrolled: boolean) => void
}
