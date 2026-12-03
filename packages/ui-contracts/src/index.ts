export type { IUiAction } from '#src/action.type'
export { DataErrorCodeEnum, DataStatusEnum } from '#src/dataState.constant'
export type {
  DataStateType,
  IDataStateEmpty,
  IDataStateError,
  IQueryStatus,
  IToDataStateParams
} from '#src/dataState.type'
export { AuthFieldKindEnum } from '#src/templates/authTemplate.constant'
export type {
  IAuthTemplateContract,
  IAuthTemplateFieldContract,
  IAuthTemplateSocialContract
} from '#src/templates/authTemplate.type'
export {
  ScreenContentVariantEnum,
  ScreenFooterVariantEnum
} from '#src/templates/screenTemplate.constant'
export type {
  IScreenTemplateContentContract,
  IScreenTemplateFooterContract,
  IScreenTemplateHeaderContract,
  IScreenTemplateListContract,
  IScreenTemplateRootContract
} from '#src/templates/screenTemplate.type'
export { toDataState } from '#src/toDataState.helper'
// region screen-templates
export { InfoSectionKindEnum } from '#src/templates/infoTemplate.constant'
export type {
  IInfoTemplateContract,
  IInfoTemplateFooterContract,
  IInfoTemplateHeroContract,
  IInfoTemplateLink,
  IInfoTemplateRow,
  InfoTemplateSectionType
} from '#src/templates/infoTemplate.type'
export { StatusTemplateToneEnum } from '#src/templates/statusTemplate.constant'
export type { IStatusTemplateContract } from '#src/templates/statusTemplate.type'
// endregion screen-templates
