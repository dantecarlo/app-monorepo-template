// A shape of descriptors read at run time: each key with its descriptor, as
// an entry of ANALYTICS_EVENT_PROPERTIES holds them.
export type PropertyDescriptorsType = Readonly<Record<string, object>>

export interface IPickPropertiesByShapeParams {
  descriptors: PropertyDescriptorsType
  properties: Readonly<Record<string, unknown>>
}

export interface IIsAllowedValueParams {
  descriptor: object
  value: unknown
}
