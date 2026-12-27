export const VERIFIED =
  /^> \*\*Verified against the code:\*\* .*? at `(?<sha>[0-9a-f]{7,40})`/u

export const BACKTICKED = /`(?<path>[^`]+)`/gu

export const DRIFT_KIND = {
  missingPath: 'missing-path',
  noAnchor: 'no-anchor',
  stale: 'stale',
  unknownCommit: 'unknown-commit'
}
