import type { JSX } from 'react'

import {
  NAV_BAR_ICON,
  NAV_BAR_LABEL,
  NAV_BAR_PILL,
  navBarItemVariants
} from '@/components/ui/NavBar/NavBar.style'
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
    <div className={NAV_BAR_PILL} role="tablist">
      {items.map(({ icon, id, label }) => {
        const isActive = id === activeId
        return (
          <button
            aria-selected={isActive}
            className={navBarItemVariants({ active: isActive })}
            key={id}
            onClick={() => onItemPress(id)}
            role="tab"
            type="button"
          >
            <span className={NAV_BAR_ICON}>{icon}</span>
            <span className={NAV_BAR_LABEL}>{label}</span>
          </button>
        )
      })}
    </div>
  </nav>
)
