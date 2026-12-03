export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isList(value: unknown): value is unknown[] {
  return Array.isArray(value);
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export function hasErrorCode(error: unknown, ...codes: (string | number)[]): boolean {
  return isRecord(error) && (typeof error.code === 'string' || typeof error.code === 'number') && codes.includes(error.code);
}
