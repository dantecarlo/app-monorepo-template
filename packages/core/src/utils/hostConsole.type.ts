export interface IHostConsole {
  error: (...args: readonly unknown[]) => void
  warn: (...args: readonly unknown[]) => void
}
