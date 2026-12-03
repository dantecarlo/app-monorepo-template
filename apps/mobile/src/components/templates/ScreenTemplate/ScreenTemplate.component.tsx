import { KeyboardAvoidingView } from 'react-native'

import { SCREEN_TEMPLATE_KEYBOARD_BEHAVIOR } from '@/components/templates/ScreenTemplate/ScreenTemplate.constant'
import { SCREEN_TEMPLATE_STYLES as styles } from '@/components/templates/ScreenTemplate/ScreenTemplate.style'
import type { IScreenTemplateRootProps } from '@/components/templates/ScreenTemplate/ScreenTemplate.type'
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

  return (
    <ScreenTemplateScrollContext.Provider value={scroll}>
      <Screen safeArea={safeArea}>
        {avoidKeyboard === true ? (
          <KeyboardAvoidingView
            behavior={SCREEN_TEMPLATE_KEYBOARD_BEHAVIOR}
            style={styles.fill}
          >
            {children}
          </KeyboardAvoidingView>
        ) : (
          children
        )}
      </Screen>
    </ScreenTemplateScrollContext.Provider>
  )
}
