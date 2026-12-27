import { resolve, join } from 'node:path'
export const PACKAGE_DIR = resolve(import.meta.dirname, '../packages/supabase')

export const MIGRATIONS_DIR = join(PACKAGE_DIR, 'supabase', 'migrations')

export const TESTS_DIR = join(PACKAGE_DIR, 'supabase', 'tests')

export const PACKAGE_MANIFEST = join(PACKAGE_DIR, 'package.json')

export const SQL_EXTENSION = '.sql'

export const BUNDLE_PREFIX = 'app-supabase-test-db-'
