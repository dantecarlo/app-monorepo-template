// The closed action vocabulary. A seventh verb is a design conversation,
// never an ad-hoc script — that is the whole point of the closed set.
export const ACTION_VERBS = {
  copy: ['from', 'to'],
  'patch-json': ['file', 'op', 'path'],
  'remove-dep': ['file', 'name', 'scope'],
  'remove-workspace': ['entry'],
  remove: ['paths'],
  render: ['from', 'to']
}

export const MANIFEST_VERSION = 1

export const KEBAB_CASE_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
