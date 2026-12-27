export const CHECK_FLAG = '--check'

export const CRLF = '\r\n'

export const LF = '\n'

export const BLOCK_RE =
  /^<!-- generated:(?<id>[\w./-]+) -->\n(?<body>[\s\S]*?)^<!-- \/generated:\k<id> -->$/gmu

export const REGENERATE_HINT = 'run `pnpm docs:generate` and commit the result'
