export function isRecord(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}
export function isList(value) {
    return Array.isArray(value);
}
export function errorMessage(error) {
    return error instanceof Error ? error.message : String(error);
}
export function hasErrorCode(error, ...codes) {
    return isRecord(error) && (typeof error.code === 'string' || typeof error.code === 'number') && codes.includes(error.code);
}
