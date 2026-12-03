import { View } from 'react-native'

import { BULLET_LIST_STYLES } from '@/components/ui/BulletList/BulletList.style'
import type { IBulletListProps } from '@/components/ui/BulletList/BulletList.type'
import { Text } from '@/components/ui/Text/Text.component'
import { useThemedStyles } from '@/lib/theme/useThemedStyles.hook'

export const BulletList = ({ items }: IBulletListProps) => {
  const styles = useThemedStyles({ styles: BULLET_LIST_STYLES })

  return (
    <View role="list" style={styles.root}>
      {items.map((item) => (
        <View key={item} role="listitem" style={styles.item}>
          <View style={styles.marker}>
            <View style={styles.dot} />
          </View>
          <Text style={styles.text} variant="body">
            {item}
          </Text>
        </View>
      ))}
    </View>
  )
}
