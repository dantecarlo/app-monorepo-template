export const EVAL = 'eval'

export const FIND = 'find'

export const FD = 'fd'

export const XARGS = 'xargs'

export const TRAP = 'trap'

export const TRAP_RESET = '-'

export const POWERSHELLS = new Set(['powershell', 'pwsh'])

export const WINDOWS_POWERSHELL = 'powershell'

export const EXPRESSIONS = new Set(['iex', 'invoke-expression'])

export const SPACE = ' '

export const END_OF_OPTIONS = '--'

export const COMMAND_PARAMETER = 'command'

export const ENCODED_PARAMETER = 'encodedcommand'

export const FILE_PARAMETER = 'file'

// The shortest prefix of each parameter PowerShell reads as it: `-c` for
// -Command, `-en` for -EncodedCommand (`-e` and `-ec` are its aliases),
// `-f` for -File.
export const PREFIX_FROM = Object.freeze({
  [COMMAND_PARAMETER]: 1,
  [ENCODED_PARAMETER]: 2,
  [FILE_PARAMETER]: 1
})

export const ENCODED_ALIASES = new Set(['e', 'ec'])

// The parameters of powershell.exe that take the next word, which a
// command after them does not start at.
export const POWERSHELL_VALUED = new Set([
  'config',
  'configurationname',
  'custompipename',
  'ep',
  'ex',
  'executionpolicy',
  'i',
  'if',
  'inputformat',
  'o',
  'of',
  'outputformat',
  'psconsolefile',
  'settings',
  'settingsfile',
  'v',
  'version',
  'w',
  'wd',
  'windowstyle',
  'workingdirectory'
])

export const PARAMETER = /^[-/](?<name>[A-Za-z]+)$/u

export const BASE64 = 'base64'

export const UTF16 = 'utf16le'
