import type { JSX } from 'react'

import { INFO_TEMPLATE } from '@/components/templates/InfoTemplate/InfoTemplate.style'
import type { IInfoTemplateSectionProps } from '@/components/templates/InfoTemplate/InfoTemplate.type'
import { InfoTemplateSectionBody } from '@/components/templates/InfoTemplate/InfoTemplateSectionBody.component'
import { Text } from '@/components/ui/Text'

// A section is a region named by its heading, when it has one.
export const InfoTemplateSection = ({
  section
}: IInfoTemplateSectionProps): JSX.Element => (
  <section
    aria-labelledby={section.title === undefined ? undefined : section.id}
    className={INFO_TEMPLATE.SECTION}
  >
    {section.title === undefined ? null : (
      <Text as="h2" tone="secondary" variant="label">
        <span id={section.id}>{section.title}</span>
      </Text>
    )}
    <InfoTemplateSectionBody section={section} />
  </section>
)
