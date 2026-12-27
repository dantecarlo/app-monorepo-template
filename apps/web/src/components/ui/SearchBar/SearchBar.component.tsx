import type { JSX } from 'react'

import { Icon } from '@/components/ui/Icon/Icon.component'
import { ICON_NAME } from '@/components/ui/Icon/Icon.constant'
import {
  SEARCH_BAR,
  SEARCH_BAR_ICON_SIZE
} from '@/components/ui/SearchBar/SearchBar.constant'
import type { ISearchBarProps } from '@/components/ui/SearchBar/SearchBar.type'

export const SearchBar = ({
  accessibilityLabel,
  onChangeText,
  placeholder,
  value
}: ISearchBarProps): JSX.Element => (
  <div className={SEARCH_BAR.CONTAINER}>
    <Icon decorative name={ICON_NAME.SEARCH} size={SEARCH_BAR_ICON_SIZE} />
    <input
      aria-label={accessibilityLabel}
      className={SEARCH_BAR.INPUT}
      onChange={(e) => onChangeText(e.target.value)}
      placeholder={placeholder}
      type="search"
      value={value}
    />
  </div>
)
