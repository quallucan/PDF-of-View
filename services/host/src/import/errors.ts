export class ImportError extends Error {
  constructor(
    public readonly code: string,
    public readonly httpStatus?: number,
    public readonly retryAfterMs?: number,
  ) {
    super(code);
    this.name = 'ImportError';
  }
}
export function importFailure(code: string): never {
  throw new ImportError(code);
}
