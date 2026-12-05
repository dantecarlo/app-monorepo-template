import type { JSX } from 'react'

import { Screen } from '@/components/ui/Screen/Screen.component'
import { SCREEN_TEMPLATE } from '@/templates/ScreenTemplate/ScreenTemplate.style'
import type { ScreenTemplateRootPropsType } from '@/templates/ScreenTemplate/ScreenTemplate.type'

export const ScreenTemplateRoot = ({
  children,
  safeArea
}: ScreenTemplateRootPropsType): JSX.Element => (
  <Screen className={SCREEN_TEMPLATE.ROOT} safeArea={safeArea}>
    {children}
  </Screen>
)
