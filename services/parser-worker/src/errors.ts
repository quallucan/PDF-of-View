export class ParserError extends Error {
  constructor(public readonly code: string) {
    super(code);
    this.name = 'ParserError';
  }
}
export function parserFailure(error: unknown): string {
  if (error instanceof ParserError && /^[A-Z][A-Z0-9_]{1,63}$/.test(error.code))
    return error.code;
  const name =
    error && typeof error === 'object' && 'name' in error ? error.name : null;
  if (name === 'PasswordException') return 'ENCRYPTED_PDF';
  if (name === 'InvalidPDFException' || name === 'FormatError')
    return 'INVALID_PDF';
  return 'PARSER_FAILED';
}
