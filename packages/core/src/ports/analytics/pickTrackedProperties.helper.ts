import { ANALYTICS_EVENT_PROPERTIES } from '#src/ports/analytics/analyticsProperties.constant'
import { pickPropertiesByShape } from '#src/ports/analytics/pickPropertiesByShape.helper'
import type { PropertyDescriptorsType } from '#src/ports/analytics/pickPropertiesByShape.type'
import type { IPickTrackedPropertiesParams } from '#src/ports/analytics/pickTrackedProperties.type'

/**
 * The properties of a `track` call that its event's entry in
 * ANALYTICS_EVENT_PROPERTIES allows, read at run time. The compiler checks an
 * inline object literal; a pre-built object or a cast reaches `track` without
 * that check, so every adapter runs this before the event leaves.
 */
export const pickTrackedProperties = ({
  event,
  properties
}: IPickTrackedPropertiesParams): Record<string, unknown> =>
  pickPropertiesByShape({
    descriptors: ANALYTICS_EVENT_PROPERTIES[
      event
    ] as PropertyDescriptorsType,
    properties
  })
