// What the shell expands inside a here-doc whose delimiter is not quoted.
export const EXPANDS = /[$`]/u

// What it expands in a word outside quotes, a variable aside: a glob, a brace
// list and the home folder.
export const EXPANDS_BARE = /[*?[{~]/u

export const HERE_STRING = '<<<'

// The redirect that feeds stdin a file, which the guard does not read.
export const FILE_REDIRECT = '<'

// The one that opens a file to read and write.
export const OPEN_REDIRECT = '<>'

// The operand that names stdin itself.
export const STDIN_OPERAND = '-'

export const CAT = 'cat'

// The programs that print their own words, and what each may rewrite in them:
// a shell's echo reads escapes with `-e`, or always; printf reads its format.
export const PRINTERS = Object.freeze({ echo: /\\/u, printf: /[%\\]/u })

// The options echo takes; it prints any other word.
export const ECHO_OPTION = /^-[neE]+$/u

// What no word of the command holds.
export const UNREAD = Object.freeze({ settled: false, texts: [] })
