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
export function redactString(input) {
    return input
        .replace(BEARER_REGEX, 'Bearer [REDACTED]')
        .replace(EMAIL_REGEX, '[REDACTED_EMAIL]')
        .replace(PHONE_REGEX, '[REDACTED_PHONE]');
}
export function redactValue(value, keyHint) {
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
        const out = {};
        for (const [k, v] of Object.entries(value)) {
            out[k] = redactValue(v, k);
        }
        return out;
    }
    return value;
}
export class PiiSafeLogger {
    sink;
    constructor(sink) {
        this.sink =
            sink ??
                ((entry) => {
                    process.stdout.write(`${JSON.stringify(entry)}\n`);
                });
    }
    log(level, message, context) {
        const entry = {
            level,
            message: redactString(message),
            correlationId: context.correlationId,
            schoolId: context.schoolId ?? null,
            branchId: context.branchId ?? null,
            timestamp: new Date().toISOString(),
            metadata: context.metadata
                ? redactValue(context.metadata)
                : undefined,
        };
        this.sink(entry);
        return entry;
    }
}
//# sourceMappingURL=pii-safe-logger.js.map