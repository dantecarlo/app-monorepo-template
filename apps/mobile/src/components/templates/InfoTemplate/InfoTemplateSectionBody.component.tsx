import { InfoSectionKindEnum } from '@app/ui-contracts'

import type { IInfoTemplateSectionProps } from '@/components/templates/InfoTemplate/InfoTemplate.type'
import { BulletList } from '@/components/ui/BulletList'
import { GlassCard } from '@/components/ui/GlassCard'
import { ListRow } from '@/components/ui/ListRow'
import { Text } from '@/components/ui/Text'

// Each kind of section renders through the ui block that owns its look.
export const InfoTemplateSectionBody = ({
  section
}: IInfoTemplateSectionProps) => {
  switch (section.kind) {
    case InfoSectionKindEnum.BULLETS:
      return (
        <GlassCard>
          <BulletList items={section.items} />
        </GlassCard>
      )
    case InfoSectionKindEnum.LINKS:
      return (
        <GlassCard padding="none">
          {section.links.map((link, index) => (
            <ListRow
              isFirst={index === 0}
              key={link.id}
              onPress={link.onPress}
              title={link.label}
            />
          ))}
        </GlassCard>
      )
    case InfoSectionKindEnum.ROWS:
      return (
        <GlassCard padding="none">
          {section.rows.map((row, index) => (
            <ListRow
              isFirst={index === 0}
              key={row.label}
              title={row.label}
              trailing={<Text variant="body">{row.value}</Text>}
            />
          ))}
        </GlassCard>
      )
    case InfoSectionKindEnum.TEXT:
      return (
        <GlassCard>
          <Text variant="body">{section.body}</Text>
        </GlassCard>
      )
  }
}
