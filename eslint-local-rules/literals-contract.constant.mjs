// ---------------------------------------------------------------------------
// The literals contract (harness/literals LIT-27): where it lives and the
// fields it holds, read by ./literals-contract.detect.mjs.
// ---------------------------------------------------------------------------

export const LITERALS_CONTRACT_FILE = '.agents/contracts/literals.json'

// The field every contract of this repository may carry to say what it is.
export const COMMENT_FIELD = '$comment'

// Each field, and the shape its value takes.
export const FIELD_SHAPE = Object.freeze({
  KIND_MAP: 'an object of kinds to files',
  NAMED_TEXTS: 'an object of names to texts',
  TEXT: 'a non-empty text'
})

export const LITERALS_CONTRACT_FIELDS = Object.freeze({
  catalogs: FIELD_SHAPE.TEXT,
  copyLayer: FIELD_SHAPE.TEXT,
  homes: FIELD_SHAPE.KIND_MAP,
  sharedKeyRoots: FIELD_SHAPE.NAMED_TEXTS,
  tokenSource: FIELD_SHAPE.TEXT,
  translatorHook: FIELD_SHAPE.TEXT,
  translatorSeam: FIELD_SHAPE.TEXT
})

export const TEXT_ENCODING = 'utf8'
