import type {
  IInfoTemplateContract,
  InfoTemplateSectionType
} from '@app/ui-contracts'

// The info preset takes its props from @app/ui-contracts; the web adds none.
export type InfoTemplatePropsType = IInfoTemplateContract

export interface IInfoTemplateSectionProps {
  section: InfoTemplateSectionType
}
