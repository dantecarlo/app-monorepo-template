import type { JSX } from 'react'

import {
  NAV_BAR_ITEM_ACTIVE_CLASS,
  NAV_BAR_ITEM_BASE_CLASS,
  NAV_BAR_ITEM_INACTIVE_CLASS,
  NAV_BAR_LABEL_CLASS,
  NAV_BAR_PILL_CLASS
} from '@/components/ui/NavBar/NavBar.constant'
import type { INavBarProps } from '@/components/ui/NavBar/NavBar.type'

/**
 * Glass pill navigation bar: its look only, the template that renders it
 * positions it. Navigation-agnostic: caller owns routing.
 */
export const NavBar = ({
  activeId,
  ariaLabel,
  items,
  onItemPress
}: INavBarProps): JSX.Element => (
  <nav aria-label={ariaLabel}>
    <div className={NAV_BAR_PILL_CLASS} role="tablist">
      {items.map(({ icon, id, label }) => {
        const isActive = id === activeId
        const itemClass = [
          NAV_BAR_ITEM_BASE_CLASS,
          isActive
            ? NAV_BAR_ITEM_ACTIVE_CLASS
            : NAV_BAR_ITEM_INACTIVE_CLASS
        ].join(' ')

        return (
          <button
            aria-selected={isActive}
            className={itemClass}
            key={id}
            onClick={() => onItemPress(id)}
            role="tab"
            type="button"
          >
            <span className="text-nav-icon leading-none">{icon}</span>
            <span className={NAV_BAR_LABEL_CLASS}>{label}</span>
          </button>
        )
      })}
    </div>
  </nav>
)
