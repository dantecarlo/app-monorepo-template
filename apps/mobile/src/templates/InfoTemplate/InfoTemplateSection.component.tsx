import { View } from 'react-native'

import { Text } from '@/components/ui/Text'
import { INFO_TEMPLATE_STYLES as styles } from '@/templates/InfoTemplate/InfoTemplate.style'
import type { IInfoTemplateSectionProps } from '@/templates/InfoTemplate/InfoTemplate.type'
import { InfoTemplateSectionBody } from '@/templates/InfoTemplate/InfoTemplateSectionBody.component'

// A section is its heading, when it has one, over its body.
export const InfoTemplateSection = ({
  section
}: IInfoTemplateSectionProps) => (
  <View style={styles.section}>
    {section.title === undefined ? null : (
      <Text accessibilityRole="header" variant="label">
        {section.title}
      </Text>
    )}
    <InfoTemplateSectionBody section={section} />
  </View>
)
