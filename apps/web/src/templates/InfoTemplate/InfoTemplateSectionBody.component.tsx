import { InfoSectionKindEnum } from '@app/ui-contracts'
import type { JSX } from 'react'

import { BulletList } from '@/components/ui/BulletList'
import { GlassCard } from '@/components/ui/GlassCard'
import { GLASS_CARD_PADDING } from '@/components/ui/GlassCard/GlassCard.constant'
import { ListRow } from '@/components/ui/ListRow'
import { Text } from '@/components/ui/Text'
import {
  TEXT_ELEMENT,
  TEXT_TONE,
  TEXT_VARIANT
} from '@/components/ui/Text/Text.constant'
import type { IInfoTemplateSectionProps } from '@/templates/InfoTemplate/InfoTemplate.type'

// Each kind of section renders through the ui block that owns its look.
export const InfoTemplateSectionBody = ({
  section
}: IInfoTemplateSectionProps): JSX.Element => {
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
          {section.links.map((link) => (
            <ListRow
              key={link.id}
              onClick={link.onPress}
              title={link.label}
            />
          ))}
        </GlassCard>
      )
    case InfoSectionKindEnum.ROWS:
      return (
        <GlassCard padding={GLASS_CARD_PADDING.NONE}>
          {section.rows.map((row) => (
            <ListRow
              key={row.label}
              title={row.label}
              trailing={
                <Text tone={TEXT_TONE.SECONDARY}>{row.value}</Text>
              }
            />
          ))}
        </GlassCard>
      )
    case InfoSectionKindEnum.TEXT:
      return (
        <GlassCard>
          <Text
            as={TEXT_ELEMENT.P}
            tone={TEXT_TONE.SECONDARY}
            variant={TEXT_VARIANT.BODY}
          >
            {section.body}
          </Text>
        </GlassCard>
      )
  }
}
