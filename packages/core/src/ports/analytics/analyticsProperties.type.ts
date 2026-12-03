import type { AnalyticsEventType } from '#src/ports/analytics/analyticsEvent.type'
import type { ANALYTICS_EVENT_PROPERTIES } from '#src/ports/analytics/analyticsProperties.constant'

type DescriptorsType = typeof ANALYTICS_EVENT_PROPERTIES

// The value a property descriptor allows.
type DescriptorValueType<
  TDescriptor,
  TControlId extends string
> = TDescriptor extends { values: readonly (infer TValue)[] }
  ? TValue
  : TDescriptor extends { type: 'string' }
    ? string
    : TDescriptor extends { type: 'number' }
      ? number
      : TDescriptor extends { type: 'boolean' }
        ? boolean
        : TDescriptor extends { type: 'controlId' }
          ? TControlId
          : TDescriptor extends { items: infer TItems }
            ? readonly ShapeType<TItems, TControlId>[]
            : never

type RequiredKeyType<TShape> = {
  [TKey in keyof TShape]: TShape[TKey] extends { optional: true }
    ? never
    : TKey
}[keyof TShape]

type OptionalKeyType<TShape> = Exclude<
  keyof TShape,
  RequiredKeyType<TShape>
>

// The object a shape of descriptors allows: its required keys, its optional
// keys, and no other key.
type ShapeType<TShape, TControlId extends string> = {
  -readonly [TKey in RequiredKeyType<TShape>]: DescriptorValueType<
    TShape[TKey],
    TControlId
  >
} & {
  -readonly [TKey in OptionalKeyType<TShape>]?: DescriptorValueType<
    TShape[TKey],
    TControlId
  >
}

/**
 * The properties each event carries, keyed by the event. `TControlId` is the
 * closed list of control ids of the app whose port sends `control_pressed`.
 */
export type AnalyticsPropertiesMapType<TControlId extends string> = {
  [TEvent in keyof DescriptorsType]: ShapeType<
    DescriptorsType[TEvent],
    TControlId
  >
}

// The events whose shape has no required property: a call may leave
// `properties` out.
export type AnalyticsEventWithoutPropertiesType = {
  [TEvent in AnalyticsEventType]: RequiredKeyType<
    DescriptorsType[TEvent]
  > extends never
    ? TEvent
    : never
}[AnalyticsEventType]

/**
 * One `track` call: an event of the closed list and the properties its entry
 * in ANALYTICS_EVENT_PROPERTIES allows, so a property outside that shape does
 * not compile. Never a name, an email, a phone or a raw amount: the shape
 * names every key that may travel. An event with no properties takes none; an
 * event whose properties are all optional may leave them out. `TControlId` is
 * the closed list of control ids of the app that sends `control_pressed`.
 */
export type TrackParamsType<TControlId extends string = never> = {
  [TEvent in AnalyticsEventType]: keyof DescriptorsType[TEvent] extends never
    ? { event: TEvent; properties?: never }
    : TEvent extends AnalyticsEventWithoutPropertiesType
      ? {
          event: TEvent
          properties?: AnalyticsPropertiesMapType<TControlId>[TEvent]
        }
      : {
          event: TEvent
          properties: AnalyticsPropertiesMapType<TControlId>[TEvent]
        }
}[AnalyticsEventType]
