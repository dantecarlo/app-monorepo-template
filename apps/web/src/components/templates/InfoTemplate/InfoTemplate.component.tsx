import type { JSX } from 'react'

import { INFO_TEMPLATE } from '@/components/templates/InfoTemplate/InfoTemplate.style'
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
}: IInfoTemplateProps): JSX.Element => (
  <ScreenTemplate.Root>
    <ScreenTemplate.Header
      backLabel={backLabel}
      onBack={onBack}
      title={title}
    />
    <ScreenTemplate.Content>
      {sections.map((section) => (
        <section
          aria-labelledby={section.id}
          className={INFO_TEMPLATE.SECTION}
          key={section.id}
        >
          <Text as="h2" tone="secondary" variant="label">
            <span id={section.id}>{section.title}</span>
          </Text>
          <GlassCard padding="none">
            {section.rows.map((row) => (
              <ListRow
                key={row.label}
                title={row.label}
                trailing={<Text tone="secondary">{row.value}</Text>}
              />
            ))}
          </GlassCard>
        </section>
      ))}
      {links}
    </ScreenTemplate.Content>
  </ScreenTemplate.Root>
)
