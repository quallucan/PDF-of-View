export class ParsingError extends Error {
  constructor(public readonly code: string) {
    super(code);
    this.name = 'ParsingError';
  }
}
