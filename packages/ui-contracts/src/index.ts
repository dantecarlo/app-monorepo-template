export type { IUiAction } from '#src/action.type'
export type {
  DataStateType,
  IDataStateEmpty,
  IDataStateError,
  IQueryStatus,
  IToDataStateParams
} from '#src/dataState.type'
export { DataErrorCodeEnum, DataStatusEnum } from '#src/dataState.type'
export type {
  IAuthTemplateContract,
  IAuthTemplateFieldContract,
  IAuthTemplateSocialContract
} from '#src/templates/authTemplate.type'
export { AuthFieldKindEnum } from '#src/templates/authTemplate.type'
export type {
  IScreenTemplateContentContract,
  IScreenTemplateFooterContract,
  IScreenTemplateHeaderContract,
  IScreenTemplateListContract,
  IScreenTemplateRootContract
} from '#src/templates/screenTemplate.type'
export {
  ScreenContentVariantEnum,
  ScreenFooterVariantEnum
} from '#src/templates/screenTemplate.type'
export { toDataState } from '#src/toDataState.helper'
// region screen-templates
export type {
  IInfoTemplateContract,
  IInfoTemplateFooterContract,
  IInfoTemplateHeroContract,
  IInfoTemplateLink,
  IInfoTemplateRow,
  InfoTemplateSectionType
} from '#src/templates/infoTemplate.type'
export { InfoSectionKindEnum } from '#src/templates/infoTemplate.type'
export type { IStatusTemplateContract } from '#src/templates/statusTemplate.type'
export { StatusTemplateToneEnum } from '#src/templates/statusTemplate.type'
// endregion screen-templates
