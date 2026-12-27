import { View } from 'react-native'

import { bulletListStyles } from '@/components/ui/BulletList/BulletList.style'
import type { IBulletListProps } from '@/components/ui/BulletList/BulletList.type'
import { Text } from '@/components/ui/Text/Text.component'
import { TEXT_VARIANT } from '@/components/ui/Text/Text.constant'
import { useThemedStyles } from '@/lib/theme/useThemedStyles.hook'

export const BulletList = ({ items }: IBulletListProps) => {
  const styles = useThemedStyles({ styles: bulletListStyles })

  return (
    <View role="list" style={styles.root}>
      {items.map((item) => (
        <View key={item} role="listitem" style={styles.item}>
          <View style={styles.marker}>
            <View style={styles.dot} />
          </View>
          <Text style={styles.text} variant={TEXT_VARIANT.BODY}>
            {item}
          </Text>
        </View>
      ))}
    </View>
  )
}
