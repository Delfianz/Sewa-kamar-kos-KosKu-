interface SecurityLogEntry {
  event: string;
  userId?: string;
  role?: string;
  statusCode?: number;
  path?: string;
  ip?: string;
  detail?: string;
}

export function logSecurityEvent(entry: SecurityLogEntry): void {
  if (process.env.NODE_ENV === 'test' && process.env.VERBOSE_TEST_LOGS !== 'true') {
    return;
  }
  const payload = {
    timestamp: new Date().toISOString(),
    level: 'info',
    ...entry,
  };
  console.log(JSON.stringify(payload));
}

export function logErrorEvent(event: string, message: string): void {
  if (process.env.NODE_ENV === 'test' && process.env.VERBOSE_TEST_LOGS !== 'true') {
    return;
  }
  console.error(
    JSON.stringify({
      timestamp: new Date().toISOString(),
      level: 'error',
      event,
      message,
    }),
  );
}
