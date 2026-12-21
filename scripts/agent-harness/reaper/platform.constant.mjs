export const WINDOWS = 'win32'

export const BYTES_PER_KB = 1024

export const KILL_WAIT_MS = 2000

// taskkill's exit code when no process has the pid: it already ended.
export const TASKKILL_NOT_FOUND = 128

export const NO_SUCH_PROCESS = 'ESRCH'

export const CIM_SCRIPT =
  '[Console]::OutputEncoding = [Text.Encoding]::UTF8; ' +
  'Get-CimInstance Win32_Process | Select ProcessId,ParentProcessId,Name,' +
  'CommandLine,CreationDate,WorkingSetSize | ConvertTo-Json -Compress'

// `lstart` is the absolute start time; under the C locale it is always
// `Wed Nov 25 12:03:39 2026`, and under TZ=UTC it is a UTC time.
export const POSIX_ENV = Object.freeze({ LC_ALL: 'C', TZ: 'UTC' })

export const LISTING = Object.freeze({
  posix: { args: ['-eo', 'pid=,ppid=,lstart=,rss=,args='], command: 'ps' },
  windows: {
    args: ['-NoProfile', '-NonInteractive', '-Command', CIM_SCRIPT],
    command: 'powershell'
  }
})

// PowerShell 5.1 writes a date as "/Date(<ms>)/", PowerShell 7 as ISO text.
export const DOTNET_DATE = /^\/Date\((-?\d+)\)\/$/u

// pid, ppid, the five words of lstart, rss, then the command line.
export const PS_LINE =
  /^\s*(\d+)\s+(\d+)\s+(\S+\s+\S+\s+\d+\s+[\d:]+\s+\d+)\s+(\d+)\s+(.*)$/u

export const LSTART =
  /^(?:Sun|Mon|Tue|Wed|Thu|Fri|Sat)\s+([A-Z][a-z]{2})\s+(\d{1,2})\s+(\d{2}):(\d{2}):(\d{2})\s+(\d{4})$/u

export const MONTHS = Object.freeze([
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec'
])
