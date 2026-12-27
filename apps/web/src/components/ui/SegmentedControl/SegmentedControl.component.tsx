import type { JSX } from 'react'

import {
  SEGMENTED_CONTROL_TRACK,
  segmentVariants
} from '@/components/ui/SegmentedControl/SegmentedControl.style'
import type { ISegmentedControlProps } from '@/components/ui/SegmentedControl/SegmentedControl.type'

export const SegmentedControl = ({
  activeId,
  onSegmentPress,
  segments
}: ISegmentedControlProps): JSX.Element => (
  <div className={SEGMENTED_CONTROL_TRACK} role="tablist">
    {segments.map(({ id, label }) => {
      const isActive = id === activeId
      return (
        <button
          aria-selected={isActive}
          className={segmentVariants({ active: isActive })}
          key={id}
          onClick={() => onSegmentPress(id)}
          role="tab"
          type="button"
        >
          {label}
        </button>
      )
    })}
  </div>
)
