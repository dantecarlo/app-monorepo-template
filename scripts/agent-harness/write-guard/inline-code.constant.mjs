export const INTERPRETERS = new Set([
  'node',
  'py',
  'python',
  'python3',
  'ts-node',
  'tsx'
])

// Which arguments a call writes: the destination of a copy or a link, both
// ends of a move, the first argument of everything else.
export const WRITTEN_ARGUMENTS = {
  copyFile: [1],
  cp: [1],
  link: [1],
  'os.link': [1],
  'os.rename': [0, 1],
  'os.replace': [0, 1],
  'os.symlink': [1],
  rename: [0, 1],
  'shutil.copy': [1],
  'shutil.copy2': [1],
  'shutil.copyfile': [1],
  'shutil.copymode': [1],
  'shutil.copystat': [1],
  'shutil.copytree': [1],
  'shutil.move': [0, 1],
  symlink: [1]
}

export const MAX_CALLS = 64

export const STRING = /^(['"`])((?:(?!\1)[^\\\n]|\\.)*)\1/

export const ALL_STRINGS = /(['"`])((?:(?!\1)[^\\\n]|\\.)*)\1/g

export const WRITE_MODE = /^(?:mode\s*=\s*)?(['"`])[^'"`]*[wax+][^'"`]*\1$/

// A literal that names a file: has a separator, or a name and an extension.
export const PATH_LIKE = /[\\/]|^[\w.-]+\.[A-Za-z0-9]{1,8}$/

export const FILE_PROGRAM = /^(?:execFile|execFileSync|spawn|spawnSync)$/

export const OPENERS = '([{'

export const CLOSERS = ')]}'

export const QUOTES = '\'"`'

export const TEMPLATE_DIRECTORY = /^`([^`$\\]*[\\/])\$\{/

export const CODE_FLAGS = {
  js: ['-e', '--eval', '-p', '--print', '-pe'],
  python: ['-c']
}

export const VALUED_NODE_FLAGS =
  /^-[rCm]$|^--(?:require|import|loader|conditions|input-type)$/
