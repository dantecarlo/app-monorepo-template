import { View } from 'react-native'

import { SCREEN_FOOTER_STYLES } from '@/components/ui/ScreenFooter/ScreenFooter.style'
import type { IScreenFooterProps } from '@/components/ui/ScreenFooter/ScreenFooter.type'
import { useThemedStyles } from '@/lib/theme/useThemedStyles.hook'

export const ScreenFooter = ({ children }: IScreenFooterProps) => {
  const styles = useThemedStyles({ styles: SCREEN_FOOTER_STYLES })

  return <View style={styles.root}>{children}</View>
}
