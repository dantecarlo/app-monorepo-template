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
  APPS_FOLDER,
  CONSTANT_FILE,
  KEY_SEPARATOR,
  LITERAL_KIND,
  STYLE_FILE_NAME,
  STYLE_KINDS,
  TYPE_KINDS
} from './literal.constant.mjs'
import { typeFileFor } from './type-placement.detect.mjs'

const toPosix = ({ path }) => path.replaceAll('\\', '/')

const folderOf = ({ parts }) => parts.slice(0, -1).join('/')

// The segments of the block a file sits in, from the path below its layer:
// the block, and a child that holds blocks with its block when the file is in
// one (`Inbox/components/InboxRow`).
const blockSegmentsOf = ({ layer, rest }) => {
  const [block, child, childBlock] = rest
  return layer.block.children?.[child] && childBlock && rest.length > 3
    ? [block, child, childBlock]
    : [block]
}

const placeOfApp = ({ layout, parts }) =>
  layout.placeOf({ srcPath: parts.slice(APP_SOURCE_PARTS).join('/') })

const isInBlock = ({ placed }) =>
  Boolean(placed && !placed.layer.free && placed.layer.block && placed.rest.length > 1)

// `{ folder, isBlock }`: the folder of the owner the layer contract gives the
// app file `parts`, asked of the layer reader (LIT-28), and whether it is a
// block's or a block child's folder.
export const ownerOf = ({ layout, parts }) => {
  const scope = parts.slice(0, APP_SOURCE_PARTS).join('/')
  const own = { folder: folderOf({ parts }), isBlock: false }
  const placed = placeOfApp({ layout, parts })
  if (!placed || placed.layer.free) return own
  const { layer, rest } = placed
  if (isInBlock({ placed })) {
    const folder = [scope, layer.folder, ...blockSegmentsOf({ layer, rest })].join('/')
    return { folder, isBlock: true }
  }
  if (layout.allowsConstantFile({ layer })) return own
  const constants = layout.constantsLayerOf({ layer })
  return constants ? { folder: `${scope}/${constants.folder}`, isBlock: false } : own
}

export const ownerFolderOf = ({ layout, parts }) => ownerOf({ layout, parts }).folder

// harness/literals LIT-15, LIT-22: the catalog key path of the block that owns
// the copy of the file at the repository path `path`: its layer's id, its
// block, and a child that holds blocks with its block
// (`screens.Inbox.components.InboxRow`); null for a file no block owns.
export const catalogOwnerOf = ({ layout, path }) => {
  const parts = toPosix({ path }).split('/')
  const placed = parts[0] === APPS_FOLDER ? placeOfApp({ layout, parts }) : null
  return isInBlock({ placed })
    ? [placed.layer.id, ...blockSegmentsOf(placed)].join(KEY_SEPARATOR)
    : null
}

const styleFileFor = ({ path }) =>
  `${toPosix({ path }).split('/').at(-1).split('.')[0]}.style.ts`

// The file of a kind (constant or style) a literal of `path` joins, read from
// the folders' listings on disk, never by an existence check, which ignores
// letter case on Windows and not on Linux, and spelled as on disk:
// 1. the one beside the file under the file's own name, letter case aside;
// 2. the one of the owner folder under that name;
// 3. in a block's or a block child's folder, its only one;
// 4. the one named after the file, in the owner folder.
const fileIn = ({ constantFilesIn, named, owner, parts, pattern }) => {
  const sameName = ({ folder }) =>
    constantFilesIn({ folder, pattern }).find(
      (name) => name.toLowerCase() === named.toLowerCase()
    )
  const own = folderOf({ parts })
  const beside = sameName({ folder: own })
  if (beside) return `${own}/${beside}`
  const inOwner = sameName({ folder: owner.folder })
  if (inOwner) return `${owner.folder}/${inOwner}`
  const held = constantFilesIn({ folder: owner.folder, pattern })
  return owner.isBlock && held.length === 1
    ? `${owner.folder}/${held[0]}`
    : `${owner.folder}/${named}`
}

// The file a refused literal of `kind` at the repository path `path` moves to.
export const destinationOf = ({ constantFilesIn, contract, kind, layout, path }) => {
  const parts = toPosix({ path }).split('/')
  const isApp = parts[0] === APPS_FOLDER
  const home = contract.homes[kind]
  if (home && isApp) return `${parts.slice(0, APP_SOURCE_PARTS).join('/')}/${home}`
  if (kind === LITERAL_KIND.RAW_COLOUR) return contract.tokenSource
  if (kind === LITERAL_KIND.COPY) return contract.catalogs
  if (TYPE_KINDS.has(kind)) return `${folderOf({ parts })}/${typeFileFor({ path })}`
  if (!isApp) return `${folderOf({ parts })}/${constantFileFor({ path })}`
  const isStyle = STYLE_KINDS.has(kind)
  return fileIn({
    constantFilesIn,
    named: isStyle ? styleFileFor({ path }) : constantFileFor({ path }),
    owner: ownerOf({ layout, parts }),
    parts,
    pattern: isStyle ? STYLE_FILE_NAME : CONSTANT_FILE
  })
}
