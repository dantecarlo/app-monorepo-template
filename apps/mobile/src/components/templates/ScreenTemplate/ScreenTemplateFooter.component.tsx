import { ScreenFooterVariantEnum } from '@app/ui-contracts'
import { View } from 'react-native'

import { SCREEN_TEMPLATE_STYLES as styles } from '@/components/templates/ScreenTemplate/ScreenTemplate.style'
import type { ScreenTemplateFooterPropsType } from '@/components/templates/ScreenTemplate/ScreenTemplate.type'
import { useFloatingFooter } from '@/components/templates/ScreenTemplate/useScreenTemplateFooter.hook'
import { ScreenFooter } from '@/components/ui/ScreenFooter/ScreenFooter.component'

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
