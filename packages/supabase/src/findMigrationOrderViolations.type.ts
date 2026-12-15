import type { ISqlFile } from '#src/sqlFile.type'

export interface IFindMigrationOrderViolationsParams {
  migrations: ISqlFile[]
}

export interface IMigrationCode {
  code: string
  name: string
}
