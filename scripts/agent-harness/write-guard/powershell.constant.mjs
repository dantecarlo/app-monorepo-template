import { ACTOR_KIND } from './policy.constant.mjs'
export const CMDLETS = [
  'Set-Content',
  'Out-File',
  'Add-Content',
  'New-Item',
  'Copy-Item',
  'Move-Item',
  'Remove-Item',
  'Rename-Item',
  'Clear-Content',
  'Tee-Object'
]

// Their aliases in Windows PowerShell and PowerShell 7, `md` and `mkdir`
// (New-Item -ItemType Directory) included.
export const ALIASES = [
  'sc',
  'ac',
  'clc',
  'ni',
  'md',
  'mkdir',
  'cp',
  'copy',
  'cpi',
  'mv',
  'move',
  'mi',
  'rm',
  'del',
  'erase',
  'rd',
  'rmdir',
  'ri',
  'ren',
  'rni',
  'tee'
]

export const WRITE_CMDLETS = Object.freeze([...CMDLETS, ...ALIASES])

// A token of a command as redirectOf reads it: a single-quoted string (no
// escapes), a double-quoted one (a backtick escapes), a backtick and the
// character it escapes, the operator `>` or `>>`, or a run of anything else.
export const REDIRECT_TOKEN = /'[^']*'?|"(?:`[\s\S]?|[^"`])*"?|`[\s\S]?|>>?|[^'"`>]+/gu

export const STREAM = /^[\d*]$/u

export const NULL_TARGET = /^\s*\$null\b/iu

export const POLICED = [ACTOR_KIND.readOnly, ACTOR_KIND.surface]

// -- a copy or a move, by its destination -----------------------------------
export const COPIES = new Set(['copy', 'copy-item', 'cp', 'cpi'])

export const MOVES = new Set(['mi', 'move', 'move-item', 'mv'])

export const STATEMENT_END = /[;|\n]/u

// A token: a run of quoted strings and other non-blank characters.
export const TOKEN = /(?:"[^"]*"|'[^']*'|[^\s'"])+/gu

export const QUOTED = /^(['"])(.*)\1$/su

export const TRAILING_SEPARATORS = /[\\/]+$/u

export const FOLDER_SPELLING = /^\.{1,2}$|[\\/]$/u

// -- the parameters of Copy-Item and Move-Item, as PowerShell binds them ----
export const ROLE = Object.freeze({
  destination: 'destination',
  source: 'source',
  switch: 'switch',
  valued: 'valued'
})

// The cmdlets' own parameters and the common ones, by their full name.
export const PARAMETERS = {
  confirm: ROLE.switch,
  container: ROLE.switch,
  credential: ROLE.valued,
  debug: ROLE.switch,
  destination: ROLE.destination,
  erroraction: ROLE.valued,
  errorvariable: ROLE.valued,
  exclude: ROLE.valued,
  filter: ROLE.valued,
  force: ROLE.switch,
  fromsession: ROLE.valued,
  include: ROLE.valued,
  informationaction: ROLE.valued,
  informationvariable: ROLE.valued,
  literalpath: ROLE.source,
  outbuffer: ROLE.valued,
  outvariable: ROLE.valued,
  passthru: ROLE.switch,
  path: ROLE.source,
  pipelinevariable: ROLE.valued,
  progressaction: ROLE.valued,
  recurse: ROLE.switch,
  tosession: ROLE.valued,
  usetransaction: ROLE.switch,
  verbose: ROLE.switch,
  warningaction: ROLE.valued,
  warningvariable: ROLE.valued,
  whatif: ROLE.switch
}

export const PARAMETER_ALIASES = {
  cf: 'confirm',
  db: 'debug',
  ea: 'erroraction',
  ev: 'errorvariable',
  infa: 'informationaction',
  iv: 'informationvariable',
  lp: 'literalpath',
  ob: 'outbuffer',
  ov: 'outvariable',
  proga: 'progressaction',
  pspath: 'literalpath',
  pv: 'pipelinevariable',
  usetx: 'usetransaction',
  vb: 'verbose',
  wa: 'warningaction',
  wi: 'whatif',
  wv: 'warningvariable'
}

// `-Name`, `-Name:value` or `-Name:` with the value next.
export const PARAMETER = /^-([A-Za-z]+)(?::(.*))?$/su

// Which role an ambiguous prefix is read as: one that could be
// -Destination is read as it, and one that could be a source as a source,
// so an ambiguous spelling is never read as a harmless one.
export const PREFIX_ORDER = [
  ROLE.destination,
  ROLE.source,
  ROLE.valued,
  ROLE.switch
]
