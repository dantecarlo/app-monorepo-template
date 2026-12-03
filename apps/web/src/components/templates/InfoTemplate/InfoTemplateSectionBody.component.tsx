import { InfoSectionKindEnum } from '@app/ui-contracts'
import type { JSX } from 'react'

import type { IInfoTemplateSectionProps } from '@/components/templates/InfoTemplate/InfoTemplate.type'
import { BulletList } from '@/components/ui/BulletList'
import { GlassCard } from '@/components/ui/GlassCard'
import { ListRow } from '@/components/ui/ListRow'
import { Text } from '@/components/ui/Text'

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
        <GlassCard padding="none">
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
        <GlassCard padding="none">
          {section.rows.map((row) => (
            <ListRow
              key={row.label}
              title={row.label}
              trailing={<Text tone="secondary">{row.value}</Text>}
            />
          ))}
        </GlassCard>
      )
    case InfoSectionKindEnum.TEXT:
      return (
        <GlassCard>
          <Text as="p" tone="secondary" variant="body">
            {section.body}
          </Text>
        </GlassCard>
      )
  }
}
