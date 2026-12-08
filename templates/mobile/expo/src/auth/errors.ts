/**
 * Returns a fixed message for the screen. Server error text can describe
 * internal state or whether an account exists, so it is never shown; a
 * development build logs it to the console instead.
 */
export function userFacingError(message: string, detail: unknown): string {
  if (__DEV__) console.warn(message, detail);
  return message;
}
