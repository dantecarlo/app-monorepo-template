import { Screen } from '@/components/ui/Screen/Screen.component'
import type { IScreenTemplateRootProps } from '@/templates/ScreenTemplate/ScreenTemplate.type'
import {
  ScreenTemplateFooterContext,
  useScreenTemplateFooterState
} from '@/templates/ScreenTemplate/useScreenTemplateFooter.hook'
import {
  ScreenTemplateScrollContext,
  useScreenTemplateScrollState
} from '@/templates/ScreenTemplate/useScreenTemplateScroll.hook'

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
