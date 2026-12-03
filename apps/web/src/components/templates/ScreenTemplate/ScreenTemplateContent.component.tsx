import type { JSX } from 'react'

import { SCREEN_TEMPLATE } from '@/components/templates/ScreenTemplate/ScreenTemplate.style'
import type { IScreenTemplateContentProps } from '@/components/templates/ScreenTemplate/ScreenTemplate.type'

export const ScreenTemplateContent = ({
  children,
  dockClearance
}: IScreenTemplateContentProps): JSX.Element => (
  <main
    className={
      dockClearance === true
        ? SCREEN_TEMPLATE.CONTENT_DOCKED
        : SCREEN_TEMPLATE.CONTENT
    }
  >
    {children}
  </main>
)
