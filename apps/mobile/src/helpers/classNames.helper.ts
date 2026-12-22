import { CLASS_NAME_SEPARATOR } from '@/helpers/classNames.constant'
import type { IJoinClassNamesParams } from '@/helpers/classNames.type'

// One className from a block's classes, the ones a condition leaves out
// dropped.
export const joinClassNames = ({
  classNames
}: IJoinClassNamesParams): string =>
  classNames.filter(Boolean).join(CLASS_NAME_SEPARATOR)
