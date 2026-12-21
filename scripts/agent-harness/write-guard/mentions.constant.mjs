export const MAX_MENTIONS = 256

export const SEPARATORS = /[\s'"`;&|<>(){}[\],=]+/u

export const HOME_SPELLINGS =
  /(?:\$\{HOME\}|\$HOME|\$env:USERPROFILE|\$env:HOME|%USERPROFILE%)(?=[\\/])/giu

export const TILDE = /^~(?=[\\/]|$)/u

export const DRIVE_HEAD = /^[a-zA-Z]:[\\/]/u

export const STREAM_OR_REVISION = ':'

export const UNSET = /[$%]/u
