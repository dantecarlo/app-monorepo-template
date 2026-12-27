// The Claude Code names a call of another runtime is read under.
export const EVENT = 'PreToolUse'

export const BASH = 'Bash'

export const POWERSHELL = 'PowerShell'

export const EDIT = 'Edit'

export const WRITE = 'Write'

// Codex's own name for the tool that applies a patch.
export const CODEX_PATCH_TOOL = 'apply_patch'

// The platform where both runtimes start PowerShell unless told otherwise.
export const WINDOWS = 'win32'

// The path of a patch that names no file, which `decide` refuses to read.
export const NO_PATH = ''

export const VERDICT_RANK = Object.freeze({ ask: 1, deny: 2 })
