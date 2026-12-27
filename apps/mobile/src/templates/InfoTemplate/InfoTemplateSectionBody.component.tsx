import { InfoSectionKindEnum } from '@app/ui-contracts'

import { BulletList } from '@/components/ui/BulletList'
import { GlassCard } from '@/components/ui/GlassCard'
import { GLASS_CARD_PADDING } from '@/components/ui/GlassCard/GlassCard.constant'
import { ListRow } from '@/components/ui/ListRow'
import { Text } from '@/components/ui/Text'
import { TEXT_VARIANT } from '@/components/ui/Text/Text.constant'
import type { IInfoTemplateSectionProps } from '@/templates/InfoTemplate/InfoTemplate.type'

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
        <GlassCard padding={GLASS_CARD_PADDING.NONE}>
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
        <GlassCard padding={GLASS_CARD_PADDING.NONE}>
          {section.rows.map((row, index) => (
            <ListRow
              isFirst={index === 0}
              key={row.label}
              title={row.label}
              trailing={
                <Text variant={TEXT_VARIANT.BODY}>{row.value}</Text>
              }
            />
          ))}
        </GlassCard>
      )
    case InfoSectionKindEnum.TEXT:
      return (
        <GlassCard>
          <Text variant={TEXT_VARIANT.BODY}>{section.body}</Text>
        </GlassCard>
      )
  }
}
