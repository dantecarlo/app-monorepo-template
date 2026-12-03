import { ScreenContentVariantEnum } from '@app/ui-contracts'
import { View } from 'react-native'

import { SCREEN_TEMPLATE_STYLES as styles } from '@/components/templates/ScreenTemplate/ScreenTemplate.style'
import type { IScreenTemplateContentProps } from '@/components/templates/ScreenTemplate/ScreenTemplate.type'
import { useScreenTemplateFooter } from '@/components/templates/ScreenTemplate/useScreenTemplateFooter.hook'
import { useScreenTemplateScroll } from '@/components/templates/ScreenTemplate/useScreenTemplateScroll.hook'
import { ScreenScroll } from '@/components/ui/ScreenScroll/ScreenScroll.component'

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
