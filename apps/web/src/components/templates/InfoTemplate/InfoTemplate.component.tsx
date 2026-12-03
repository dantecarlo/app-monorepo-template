import type { JSX } from 'react'

import { INFO_TEMPLATE_HERO_TONE } from '@/components/templates/InfoTemplate/InfoTemplate.constant'
import type { InfoTemplatePropsType } from '@/components/templates/InfoTemplate/InfoTemplate.type'
import { InfoTemplateFooter } from '@/components/templates/InfoTemplate/InfoTemplateFooter.component'
import { InfoTemplateSection } from '@/components/templates/InfoTemplate/InfoTemplateSection.component'
import * as ScreenTemplate from '@/components/templates/ScreenTemplate'
import { StatusMessage } from '@/components/ui/StatusMessage'

export const InfoTemplate = ({
  backLabel,
  footer,
  hero,
  onBack,
  sections,
  title
}: InfoTemplatePropsType): JSX.Element => (
  <ScreenTemplate.Root>
    <ScreenTemplate.Header
      backLabel={backLabel}
      onBack={onBack}
      title={title}
    />
    <ScreenTemplate.Content>
      {hero === undefined ? null : (
        <StatusMessage
          illustration={hero.illustration}
          message={hero.description}
          title={hero.title}
          tone={INFO_TEMPLATE_HERO_TONE}
        />
      )}
      {sections.map((section) => (
        <InfoTemplateSection key={section.id} section={section} />
      ))}
    </ScreenTemplate.Content>
    {footer === undefined ? null : (
      <InfoTemplateFooter
        meta={footer.meta}
        primaryAction={footer.primaryAction}
      />
    )}
  </ScreenTemplate.Root>
)
