import { ScrollView } from 'react-native'

import { SCREEN_TEMPLATE_SCROLL_THROTTLE } from '@/components/templates/ScreenTemplate/ScreenTemplate.constant'
import { SCREEN_TEMPLATE_STYLES as styles } from '@/components/templates/ScreenTemplate/ScreenTemplate.style'
import type { IScreenTemplateContentProps } from '@/components/templates/ScreenTemplate/ScreenTemplate.type'
import { useScreenTemplateScroll } from '@/components/templates/ScreenTemplate/useScreenTemplateScroll.hook'

export const ScreenTemplateContent = ({
  children,
  dockClearance
}: IScreenTemplateContentProps) => {
  const { setIsScrolled } = useScreenTemplateScroll()

  return (
    <ScrollView
      contentContainerStyle={[
        styles.content,
        dockClearance === true ? styles.contentDocked : undefined
      ]}
      keyboardShouldPersistTaps="handled"
      onScroll={(event) =>
        setIsScrolled(event.nativeEvent.contentOffset.y > 0)
      }
      scrollEventThrottle={SCREEN_TEMPLATE_SCROLL_THROTTLE}
      style={styles.fill}
    >
      {children}
    </ScrollView>
  )
}
