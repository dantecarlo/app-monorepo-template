import type {
  IScreenTemplateContentContract,
  IScreenTemplateFooterContract,
  IScreenTemplateHeaderContract,
  IScreenTemplateListContract,
  IScreenTemplateRootContract
} from '@app/ui-contracts'

import type { IScreenHeaderProps } from '@/components/ui/ScreenHeader/ScreenHeader.type'

// The parts of the base template take their contracts from @app/ui-contracts.
// What a phone adds on top is named here.

export interface IScreenTemplateRootProps extends IScreenTemplateRootContract {
  /** Keeps the bottom of the screen, a docked footer with it, above the keyboard. */
  avoidKeyboard?: boolean
}

/** A phone adds the icon of the header's action. */
export type ScreenTemplateHeaderPropsType = IScreenTemplateHeaderContract &
  Pick<IScreenHeaderProps, 'actionName'>

export interface IScreenTemplateContentProps extends IScreenTemplateContentContract {
  /** Pull-to-refresh on a scrolling content, offered only when it is passed. */
  onRefresh?: () => void
  refreshing?: boolean
}

export interface IScreenTemplateListProps<
  TItem
> extends IScreenTemplateListContract<TItem> {
  /** Pull-to-refresh, offered only when it is passed. */
  onRefresh?: () => void
}

export type ScreenTemplateFooterPropsType = IScreenTemplateFooterContract

// What Root shares with its parts: whether the content left its top, for the
// header, and whether a floating footer is shown, for the content's room.
export interface IScreenTemplateScroll {
  isScrolled: boolean
  setIsScrolled: (isScrolled: boolean) => void
}

export interface IScreenTemplateFooter {
  hasFloatingFooter: boolean
  setHasFloatingFooter: (hasFloatingFooter: boolean) => void
}

export interface IUseFloatingFooterParams {
  isFloating: boolean
}
