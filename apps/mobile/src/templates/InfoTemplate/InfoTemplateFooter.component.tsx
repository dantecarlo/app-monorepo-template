import type { IInfoTemplateFooterContract } from '@app/ui-contracts'
import { View } from 'react-native'

import { Button } from '@/components/ui/Button'
import { BUTTON_VARIANT } from '@/components/ui/Button/Button.constant'
import { Text } from '@/components/ui/Text'
import { TEXT_VARIANT } from '@/components/ui/Text/Text.constant'
import { infoTemplateStyles as styles } from '@/templates/InfoTemplate/InfoTemplate.style'
import * as ScreenTemplate from '@/templates/ScreenTemplate'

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
            variant={BUTTON_VARIANT.PRIMARY}
          >
            {primaryAction.label}
          </Button>
        </View>
      )}
      {meta === undefined ? null : (
        <Text variant={TEXT_VARIANT.CAPTION}>{meta}</Text>
      )}
    </View>
  </ScreenTemplate.Footer>
)
