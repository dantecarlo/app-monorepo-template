import type {
  IIsAllowedValueParams,
  IPickPropertiesByShapeParams,
  PropertyDescriptorsType
} from '#src/ports/analytics/pickPropertiesByShape.type'

// The descriptor type whose values are checked as strings: a control id is
// one of the app's closed list, which only the compiler knows.
const CONTROL_ID_TYPE = 'controlId'

const STRING_TYPE = 'string'

// Whether a value is what a descriptor allows: one of its closed values, a
// value of its open type, or a list.
const isAllowedValue = ({ descriptor, value }: IIsAllowedValueParams) => {
  if ('values' in descriptor) {
    return (descriptor.values as readonly unknown[]).includes(value)
  }
  if ('items' in descriptor) return Array.isArray(value)
  const { type } = descriptor as { type: string }
  return typeof value === (type === CONTROL_ID_TYPE ? STRING_TYPE : type)
}

const isRecord = (entry: unknown): entry is Record<string, unknown> =>
  typeof entry === 'object' && entry !== null

/**
 * The properties a shape of descriptors allows, read at run time: its keys
 * only, each with a value its descriptor allows, and each entry of a list
 * filtered to the list's item shape. A key outside the shape, a closed value
 * outside its set and a value of another type are dropped.
 */
export const pickPropertiesByShape = ({
  descriptors,
  properties
}: IPickPropertiesByShapeParams): Record<string, unknown> =>
  Object.fromEntries(
    Object.entries(properties).flatMap(([key, value]) => {
      const descriptor = descriptors[key]
      if (
        descriptor === undefined ||
        !isAllowedValue({ descriptor, value })
      ) {
        return []
      }
      if (!('items' in descriptor)) return [[key, value]]
      const items = descriptor.items as PropertyDescriptorsType
      return [
        [
          key,
          (value as readonly unknown[]).map((entry) =>
            isRecord(entry)
              ? pickPropertiesByShape({
                  descriptors: items,
                  properties: entry
                })
              : {}
          )
        ]
      ]
    })
  )
