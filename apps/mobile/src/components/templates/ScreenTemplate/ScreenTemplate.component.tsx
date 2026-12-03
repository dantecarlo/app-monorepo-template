import type { IScreenTemplateRootProps } from '@/components/templates/ScreenTemplate/ScreenTemplate.type'
import {
  ScreenTemplateFooterContext,
  useScreenTemplateFooterState
} from '@/components/templates/ScreenTemplate/useScreenTemplateFooter.hook'
import {
  ScreenTemplateScrollContext,
  useScreenTemplateScrollState
} from '@/components/templates/ScreenTemplate/useScreenTemplateScroll.hook'
import { Screen } from '@/components/ui/Screen/Screen.component'

export const ScreenTemplateRoot = ({
  avoidKeyboard,
  children,
  safeArea
}: IScreenTemplateRootProps) => {
  const scroll = useScreenTemplateScrollState()
  const footer = useScreenTemplateFooterState()

  return (
    <ScreenTemplateScrollContext.Provider value={scroll}>
      <ScreenTemplateFooterContext.Provider value={footer}>
        <Screen avoidKeyboard={avoidKeyboard} safeArea={safeArea}>
          {children}
        </Screen>
      </ScreenTemplateFooterContext.Provider>
    </ScreenTemplateScrollContext.Provider>
  )
}
