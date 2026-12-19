import { bashForce, powershellForce } from './command.mjs'
export const LAW = 'A check is never forced or skipped'

export const DENY = 'deny'

export const READERS = Object.freeze({
  Bash: bashForce,
  PowerShell: powershellForce
})

export const NO_COMMAND = 'the call names no command'
