// ---------------------------------------------------------------------------
// Where a refused literal goes (harness/literals LIT-22), resolved from the
// repository's contracts and never from text this module holds:
//
// - a kind the literals contract gives a home: that file, under the app's src/;
// - a raw colour: the token source; copy: the catalogs;
// - a literal type, or a value in a type file: the type file beside it;
// - a file of a package, which no layer contract describes: the constant file
//   beside it;
// - a file of an app: the owner the layer contract gives it, a block's folder,
//   a block child's folder, its own folder when its layer allows a constant
//   file, or the layer that holds constants only when it does not.
//
// The file names come from harness/lint-rules' own helpers, `constantFileFor`
// (LINT-06) and `typeFileFor` (LINT-08).
// ---------------------------------------------------------------------------

import { layerOf } from './architecture.detect.mjs'
import { constantFileFor } from './constant-rules.detect.mjs'
import {
  APP_SOURCE_PARTS,
  CONSTANT_SUFFIX,
  CONSTANTS_ONLY_SUFFIXES,
  LITERAL_KIND,
  TYPE_KINDS
} from './literal.constant.mjs'
import { typeFileFor } from './type-placement.detect.mjs'

const toPosix = ({ path }) => path.replaceAll('\\', '/')

const folderOf = ({ parts }) => parts.slice(0, -1).join('/')

const constantsLayerFor = ({ architecture, layer }) =>
  (architecture?.layers ?? []).find(
    (candidate) =>
      (layer.imports ?? []).includes(candidate.id) &&
      !candidate.block &&
      (candidate.suffixes ?? []).length > 0 &&
      candidate.suffixes.every((suffix) => CONSTANTS_ONLY_SUFFIXES.has(suffix))
  ) ?? null

// The folder of the owner the layer contract gives the app file `parts`.
export const ownerFolderOf = ({ architecture, parts }) => {
  const scope = parts.slice(0, APP_SOURCE_PARTS).join('/')
  const placed = layerOf({
    contract: architecture,
    srcPath: parts.slice(APP_SOURCE_PARTS).join('/')
  })
  if (!placed || placed.layer.free) return folderOf({ parts })
  const { layer, rest } = placed
  const base = `${scope}/${layer.folder}`
  if (layer.block && rest.length > 1) {
    const [block, child, childBlock] = rest
    return layer.block.children?.[child] && childBlock && rest.length > 3
      ? `${base}/${block}/${child}/${childBlock}`
      : `${base}/${block}`
  }
  if ((layer.suffixes ?? []).includes(CONSTANT_SUFFIX)) return folderOf({ parts })
  const constants = constantsLayerFor({ architecture, layer })
  return constants ? `${scope}/${constants.folder}` : folderOf({ parts })
}

// The file a refused literal of `kind` at the repository path `path` moves to.
export const destinationOf = ({ architecture, contract, kind, path }) => {
  const parts = toPosix({ path }).split('/')
  const isApp = parts[0] === 'apps'
  const home = contract.homes[kind]
  if (home && isApp) return `${parts.slice(0, APP_SOURCE_PARTS).join('/')}/${home}`
  if (kind === LITERAL_KIND.RAW_COLOUR) return contract.tokenSource
  if (kind === LITERAL_KIND.COPY) return contract.catalogs
  const beside = TYPE_KINDS.has(kind)
    ? typeFileFor({ path })
    : constantFileFor({ path })
  if (!isApp || TYPE_KINDS.has(kind)) return `${folderOf({ parts })}/${beside}`
  return `${ownerFolderOf({ architecture, parts })}/${beside}`
}
