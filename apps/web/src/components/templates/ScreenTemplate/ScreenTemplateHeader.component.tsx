'use client'

import type { JSX } from 'react'

import { SCREEN_TEMPLATE } from '@/components/templates/ScreenTemplate/ScreenTemplate.style'
import type { ScreenTemplateHeaderPropsType } from '@/components/templates/ScreenTemplate/ScreenTemplate.type'
import { useWindowScrolled } from '@/components/templates/ScreenTemplate/useWindowScrolled.hook'
import { ScreenHeader } from '@/components/ui/ScreenHeader/ScreenHeader.component'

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
