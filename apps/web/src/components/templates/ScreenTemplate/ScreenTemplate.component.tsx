import type { JSX } from 'react'

import { SCREEN_TEMPLATE } from '@/components/templates/ScreenTemplate/ScreenTemplate.style'
import type { IScreenTemplateRootProps } from '@/components/templates/ScreenTemplate/ScreenTemplate.type'
import { Screen } from '@/components/ui/Screen/Screen.component'

export const ScreenTemplateRoot = ({
  children,
  safeArea
}: IScreenTemplateRootProps): JSX.Element => (
  <Screen className={SCREEN_TEMPLATE.ROOT} safeArea={safeArea}>
    {children}
  </Screen>
)
