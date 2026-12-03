import type { JSX } from 'react'

import { SCREEN_TEMPLATE } from '@/components/templates/ScreenTemplate/ScreenTemplate.style'
import type { IScreenTemplateContentProps } from '@/components/templates/ScreenTemplate/ScreenTemplate.type'

export const ScreenTemplateContent = ({
  children
}: IScreenTemplateContentProps): JSX.Element => (
  <main className={SCREEN_TEMPLATE.CONTENT}>{children}</main>
)
