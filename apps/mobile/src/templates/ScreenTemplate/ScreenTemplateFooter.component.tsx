import { ScreenFooterVariantEnum } from '@app/ui-contracts'
import { View } from 'react-native'

import { ScreenFooter } from '@/components/ui/ScreenFooter/ScreenFooter.component'
import { SCREEN_TEMPLATE_STYLES as styles } from '@/templates/ScreenTemplate/ScreenTemplate.style'
import type { ScreenTemplateFooterPropsType } from '@/templates/ScreenTemplate/ScreenTemplate.type'
import { useFloatingFooter } from '@/templates/ScreenTemplate/useScreenTemplateFooter.hook'

// A docked footer sits under the content, above the keyboard when Root avoids
// it; a floating one lies over the content, which leaves room for it.
export const ScreenTemplateFooter = ({
  children,
  variant = ScreenFooterVariantEnum.DOCKED
}: ScreenTemplateFooterPropsType) => {
  const isFloating = variant === ScreenFooterVariantEnum.FLOATING
  useFloatingFooter({ isFloating })

  return isFloating ? (
    <View style={styles.floating}>{children}</View>
  ) : (
    <ScreenFooter>{children}</ScreenFooter>
  )
}
