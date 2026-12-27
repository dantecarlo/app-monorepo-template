import { View } from 'react-native'

import { Text } from '@/components/ui/Text'
import { TEXT_VARIANT } from '@/components/ui/Text/Text.constant'
import { infoTemplateStyles as styles } from '@/templates/InfoTemplate/InfoTemplate.style'
import type { IInfoTemplateSectionProps } from '@/templates/InfoTemplate/InfoTemplate.type'
import { InfoTemplateSectionBody } from '@/templates/InfoTemplate/InfoTemplateSectionBody.component'

// A section is its heading, when it has one, over its body.
export const InfoTemplateSection = ({
  section
}: IInfoTemplateSectionProps) => (
  <View style={styles.section}>
    {section.title === undefined ? null : (
      <Text accessibilityRole="header" variant={TEXT_VARIANT.LABEL}>
        {section.title}
      </Text>
    )}
    <InfoTemplateSectionBody section={section} />
  </View>
)
