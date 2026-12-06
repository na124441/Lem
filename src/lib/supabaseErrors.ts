/**
 * Helpers for safely detecting schema/migration readiness and handling Supabase errors
 * without crashing or fabricating fake records.
 */
export function isMissingMigrationError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const e = error as { code?: string; message?: string; status?: number };
  return (
    e.code === '42P01' ||
    e.code === '42703' ||
    e.code === 'PGRST205' ||
    e.code === 'PGRST202' ||
    e.status === 404 ||
    (typeof e.message === 'string' &&
      (e.message.includes('does not exist') ||
        e.message.includes('schema cache') ||
        e.message.includes('Could not find the function')))
  );
}

export function getErrorMessage(error: unknown, fallback = 'Operation failed'): string {
  if (error instanceof Error) return error.message;
  if (error && typeof error === 'object' && 'message' in error) {
    const msg = (error as { message?: unknown }).message;
    if (typeof msg === 'string' && msg.trim()) return msg;
  }
  return fallback;
}
