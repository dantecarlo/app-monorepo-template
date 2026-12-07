import type { JSX } from 'react'

import { SCREEN_TEMPLATE } from '@/templates/ScreenTemplate/ScreenTemplate.style'
import type { ScreenTemplateContentPropsType } from '@/templates/ScreenTemplate/ScreenTemplate.type'

export const ScreenTemplateContent = ({
  children
}: ScreenTemplateContentPropsType): JSX.Element => (
  <main className={SCREEN_TEMPLATE.CONTENT}>{children}</main>
)
