import type { JSX } from 'react'

import { SCREEN_TEMPLATE } from '@/components/templates/ScreenTemplate/ScreenTemplate.style'
import type { IScreenTemplateFooterProps } from '@/components/templates/ScreenTemplate/ScreenTemplate.type'
import { ScreenFooter } from '@/components/ui/ScreenFooter/ScreenFooter.component'

export const ScreenTemplateFooter = ({
  children
}: IScreenTemplateFooterProps): JSX.Element => (
  <div className={SCREEN_TEMPLATE.FOOTER}>
    <ScreenFooter>{children}</ScreenFooter>
  </div>
)
