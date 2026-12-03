import { View } from 'react-native'

import { INFO_TEMPLATE_STYLES as styles } from '@/components/templates/InfoTemplate/InfoTemplate.style'
import type { IInfoTemplateSectionProps } from '@/components/templates/InfoTemplate/InfoTemplate.type'
import { InfoTemplateSectionBody } from '@/components/templates/InfoTemplate/InfoTemplateSectionBody.component'
import { Text } from '@/components/ui/Text'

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
