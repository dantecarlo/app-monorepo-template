'use client'

import type { JSX } from 'react'

import { ScreenHeader } from '@/components/ui/ScreenHeader/ScreenHeader.component'
import { SCREEN_TEMPLATE } from '@/templates/ScreenTemplate/ScreenTemplate.style'
import type { ScreenTemplateHeaderPropsType } from '@/templates/ScreenTemplate/ScreenTemplate.type'
import { useWindowScrolled } from '@/templates/ScreenTemplate/useWindowScrolled.hook'

export const ScreenTemplateHeader = ({
  actionLabel,
  actionName,
  backLabel,
  onAction,
  onBack,
  title
}: ScreenTemplateHeaderPropsType): JSX.Element => {
  const { isScrolled } = useWindowScrolled()

  return (
    <div className={SCREEN_TEMPLATE.HEADER}>
      <ScreenHeader
        actionLabel={actionLabel}
        actionName={actionName}
        backLabel={backLabel}
        elevated={isScrolled}
        onAction={onAction}
        onBack={onBack}
        title={title}
      />
    </div>
  )
}
