export interface IToSqlCodeParams {
  /** Keep string literals: true inside a dollar-quoted body, where a string is often SQL. */
  keepStrings?: boolean
  sql: string
}
