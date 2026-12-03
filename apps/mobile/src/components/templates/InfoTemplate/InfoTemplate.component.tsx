import { View } from 'react-native'

import { INFO_TEMPLATE_STYLES as styles } from '@/components/templates/InfoTemplate/InfoTemplate.style'
import type { IInfoTemplateProps } from '@/components/templates/InfoTemplate/InfoTemplate.type'
import * as ScreenTemplate from '@/components/templates/ScreenTemplate'
import { GlassCard } from '@/components/ui/GlassCard'
import { ListRow } from '@/components/ui/ListRow'
import { Text } from '@/components/ui/Text'

export const InfoTemplate = ({
  backLabel,
  links,
  onBack,
  sections,
  title
}: IInfoTemplateProps) => (
  <ScreenTemplate.Root safeArea>
    <ScreenTemplate.Header
      backLabel={backLabel}
      onBack={onBack}
      title={title}
    />
    <ScreenTemplate.Content>
      {sections.map((section) => (
        <View key={section.id} style={styles.section}>
          <Text accessibilityRole="header" variant="label">
            {section.title}
          </Text>
          <GlassCard padding="none">
            {section.rows.map((row) => (
              <ListRow
                key={row.label}
                title={row.label}
                trailing={<Text variant="body">{row.value}</Text>}
              />
            ))}
          </GlassCard>
        </View>
      ))}
      {links}
    </ScreenTemplate.Content>
  </ScreenTemplate.Root>
)
