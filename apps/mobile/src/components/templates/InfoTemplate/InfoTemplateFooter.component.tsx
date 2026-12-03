import type { IInfoTemplateFooterContract } from '@app/ui-contracts'
import { View } from 'react-native'

import { INFO_TEMPLATE_STYLES as styles } from '@/components/templates/InfoTemplate/InfoTemplate.style'
import * as ScreenTemplate from '@/components/templates/ScreenTemplate'
import { Button } from '@/components/ui/Button'
import { Text } from '@/components/ui/Text'

// The docked footer: the primary action over the meta line.
export const InfoTemplateFooter = ({
  meta,
  primaryAction
}: IInfoTemplateFooterContract) => (
  <ScreenTemplate.Footer>
    <View style={styles.footer}>
      {primaryAction === undefined ? null : (
        <View style={styles.footerAction}>
          <Button
            fullWidth
            onPress={primaryAction.onPress}
            variant="primary"
          >
            {primaryAction.label}
          </Button>
        </View>
      )}
      {meta === undefined ? null : <Text variant="caption">{meta}</Text>}
    </View>
  </ScreenTemplate.Footer>
)
