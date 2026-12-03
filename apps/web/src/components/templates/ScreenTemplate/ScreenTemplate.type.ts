import type {
  IScreenTemplateContentContract,
  IScreenTemplateFooterContract,
  IScreenTemplateHeaderContract,
  IScreenTemplateListContract,
  IScreenTemplateRootContract
} from '@app/ui-contracts'

import type { IScreenHeaderProps } from '@/components/ui/ScreenHeader/ScreenHeader.type'

// The parts of the base template take their contracts from @app/ui-contracts.
// What the web adds on top is named here.

export type ScreenTemplateRootPropsType = IScreenTemplateRootContract

/** The web adds the icon of the header's action. */
export type ScreenTemplateHeaderPropsType = IScreenTemplateHeaderContract &
  Pick<IScreenHeaderProps, 'actionName'>

/**
 * The window is the web's one scroll host, so `scroll` and `static` render
 * the same main region: a static screen is one whose content fits.
 */
export type ScreenTemplateContentPropsType = IScreenTemplateContentContract

export type ScreenTemplateListPropsType<TItem> =
  IScreenTemplateListContract<TItem>

export type ScreenTemplateFooterPropsType = IScreenTemplateFooterContract
