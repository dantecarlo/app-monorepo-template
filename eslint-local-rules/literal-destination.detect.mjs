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

import { constantFileFor } from './constant-rules.detect.mjs'
import {
  APP_SOURCE_PARTS,
  LITERAL_KIND,
  TYPE_KINDS
} from './literal.constant.mjs'
import { typeFileFor } from './type-placement.detect.mjs'

const toPosix = ({ path }) => path.replaceAll('\\', '/')

const folderOf = ({ parts }) => parts.slice(0, -1).join('/')

// `{ folder, isBlock }`: the folder of the owner the layer contract gives the
// app file `parts`, asked of the layer reader (LIT-28), and whether it is a
// block's or a block child's folder.
export const ownerOf = ({ layout, parts }) => {
  const scope = parts.slice(0, APP_SOURCE_PARTS).join('/')
  const own = { folder: folderOf({ parts }), isBlock: false }
  const placed = layout.placeOf({
    srcPath: parts.slice(APP_SOURCE_PARTS).join('/')
  })
  if (!placed || placed.layer.free) return own
  const { layer, rest } = placed
  const base = `${scope}/${layer.folder}`
  if (layer.block && rest.length > 1) {
    const [block, child, childBlock] = rest
    const folder = layer.block.children?.[child] && childBlock && rest.length > 3
      ? `${base}/${block}/${child}/${childBlock}`
      : `${base}/${block}`
    return { folder, isBlock: true }
  }
  if (layout.allowsConstantFile({ layer })) return own
  const constants = layout.constantsLayerOf({ layer })
  return constants ? { folder: `${scope}/${constants.folder}`, isBlock: false } : own
}

export const ownerFolderOf = ({ layout, parts }) => ownerOf({ layout, parts }).folder

// The constant file a value of the file `path` joins in its owner, read from
// the folder's listing on disk, never by an existence check, which ignores
// letter case on Windows and not on Linux: the one held under the file's own
// name, letter case aside, spelled as on disk; else, in a block's or a block
// child's folder, its only one; else the one named after the file.
const constantFileIn = ({ constantFilesIn, owner, path }) => {
  const named = constantFileFor({ path })
  const held = constantFilesIn({ folder: owner.folder })
  const same = held.find((name) => name.toLowerCase() === named.toLowerCase())
  if (same) return same
  return owner.isBlock && held.length === 1 ? held[0] : named
}

// The file a refused literal of `kind` at the repository path `path` moves to.
export const destinationOf = ({ constantFilesIn, contract, kind, layout, path }) => {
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
  const owner = ownerOf({ layout, parts })
  return `${owner.folder}/${constantFileIn({ constantFilesIn, owner, path })}`
}
