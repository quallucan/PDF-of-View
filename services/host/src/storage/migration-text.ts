// Migration schema1 text rule v1. Execution, identity and packaged bytes all
// use this form; never silently strip comments/whitespace or rewrite history.
export const MIGRATION_TEXT_FORMAT = 'utf8-lf-v1';
export function canonicalMigrationSql(sql: string): string {
  if (typeof sql !== 'string' || sql.startsWith('\ufeff') || sql.includes('\0'))
    throw new Error('INVALID_MIGRATION_TEXT');
  return sql.replace(/\r\n?/g, '\n');
}
