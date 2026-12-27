import type { JSX } from 'react'

import { Text } from '@/components/ui/Text'
import {
  TEXT_ELEMENT,
  TEXT_TONE,
  TEXT_VARIANT
} from '@/components/ui/Text/Text.constant'
import { INFO_TEMPLATE } from '@/templates/InfoTemplate/InfoTemplate.style'
import type { IInfoTemplateSectionProps } from '@/templates/InfoTemplate/InfoTemplate.type'
import { InfoTemplateSectionBody } from '@/templates/InfoTemplate/InfoTemplateSectionBody.component'

// A section is a region named by its heading, when it has one.
export const InfoTemplateSection = ({
  section
}: IInfoTemplateSectionProps): JSX.Element => (
  <section
    aria-labelledby={section.title === undefined ? undefined : section.id}
    className={INFO_TEMPLATE.SECTION}
  >
    {section.title === undefined ? null : (
      <Text
        as={TEXT_ELEMENT.H2}
        tone={TEXT_TONE.SECONDARY}
        variant={TEXT_VARIANT.LABEL}
      >
        <span id={section.id}>{section.title}</span>
      </Text>
    )}
    <InfoTemplateSectionBody section={section} />
  </section>
)
