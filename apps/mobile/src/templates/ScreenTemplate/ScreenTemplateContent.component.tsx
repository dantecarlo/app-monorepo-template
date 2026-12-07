import { ScreenContentVariantEnum } from '@app/ui-contracts'
import { View } from 'react-native'

import { ScreenScroll } from '@/components/ui/ScreenScroll/ScreenScroll.component'
import { SCREEN_TEMPLATE_STYLES as styles } from '@/templates/ScreenTemplate/ScreenTemplate.style'
import type { IScreenTemplateContentProps } from '@/templates/ScreenTemplate/ScreenTemplate.type'
import { useScreenTemplateFooter } from '@/templates/ScreenTemplate/useScreenTemplateFooter.hook'
import { useScreenTemplateScroll } from '@/templates/ScreenTemplate/useScreenTemplateScroll.hook'

export const ScreenTemplateContent = ({
  children,
  onRefresh,
  refreshing,
  variant = ScreenContentVariantEnum.SCROLL
}: IScreenTemplateContentProps) => {
  const { setIsScrolled } = useScreenTemplateScroll()
  const { hasFloatingFooter } = useScreenTemplateFooter()
  const clearance = hasFloatingFooter ? styles.contentClearance : undefined

  return variant === ScreenContentVariantEnum.STATIC ? (
    <View style={[styles.fill, styles.content, clearance]}>
      {children}
    </View>
  ) : (
    <ScreenScroll
      contentStyle={[styles.content, clearance]}
      onRefresh={onRefresh}
      onScrolledChange={setIsScrolled}
      refreshing={refreshing}
    >
      {children}
    </ScreenScroll>
  )
}
