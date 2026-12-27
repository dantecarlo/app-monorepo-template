import type { IJoinUrlPathParams } from '#src/utils/joinUrlPath.type'
import { EMPTY_TEXT } from '#src/utils/text.constant'
import { URL_PATH_SEPARATOR } from '#src/utils/url.constant'

/**
 * A path under a base URL, with one separator between them however either
 * side is written; the path alone when there is no base.
 */
export const joinUrlPath = ({ base, path }: IJoinUrlPathParams): string =>
  base
    ? [
        base.replace(/\/$/, EMPTY_TEXT),
        path.replace(/^\//, EMPTY_TEXT)
      ].join(URL_PATH_SEPARATOR)
    : path
