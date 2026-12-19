const SENSITIVE_KEYS = new Set([
  'password',
  'otp',
  'token',
  'accesstoken',
  'refreshtoken',
  'secret',
  'apikey',
  'phone',
  'phonenumber',
  'email',
  'emailaddress',
  'identitynumber',
  'ssn',
  'nationalid',
  'licensenumber',
  'address',
  'residentialaddress',
  'documentcontent',
]);

const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const PHONE_REGEX = /\+?\d[\d\s\-()]{7,}\d/g;
const BEARER_REGEX = /Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi;

export function redactString(input: string): string {
  return input
    .replace(BEARER_REGEX, 'Bearer [REDACTED]')
    .replace(EMAIL_REGEX, '[REDACTED_EMAIL]')
    .replace(PHONE_REGEX, '[REDACTED_PHONE]');
}

export function redactValue(value: unknown, keyHint?: string): unknown {
  if (keyHint && SENSITIVE_KEYS.has(keyHint.toLowerCase())) {
    return '[REDACTED]';
  }
  if (typeof value === 'string') {
    return redactString(value);
  }
  if (Array.isArray(value)) {
    return value.map((item) => redactValue(item));
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = redactValue(v, k);
    }
    return out;
  }
  return value;
}

export interface LogEntry {
  readonly level: 'INFO' | 'WARN' | 'ERROR';
  readonly message: string;
  readonly correlationId: string;
  readonly schoolId?: string | null;
  readonly branchId?: string | null;
  readonly timestamp: string;
  readonly metadata?: Record<string, unknown>;
}

export class PiiSafeLogger {
  private readonly sink: (entry: LogEntry) => void;

  constructor(sink?: (entry: LogEntry) => void) {
    this.sink =
      sink ??
      ((entry) => {
        process.stdout.write(`${JSON.stringify(entry)}\n`);
      });
  }

  log(
    level: 'INFO' | 'WARN' | 'ERROR',
    message: string,
    context: {
      correlationId: string;
      schoolId?: string | null;
      branchId?: string | null;
      metadata?: Record<string, unknown>;
    },
  ): LogEntry {
    const entry: LogEntry = {
      level,
      message: redactString(message),
      correlationId: context.correlationId,
      schoolId: context.schoolId ?? null,
      branchId: context.branchId ?? null,
      timestamp: new Date().toISOString(),
      metadata: context.metadata
        ? (redactValue(context.metadata) as Record<string, unknown>)
        : undefined,
    };
    this.sink(entry);
    return entry;
  }
}
