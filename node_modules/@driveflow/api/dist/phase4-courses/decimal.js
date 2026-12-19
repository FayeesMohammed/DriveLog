export class DecimalFormatError extends Error {
    constructor(message) {
        super(message);
        this.name = 'DecimalFormatError';
    }
}
/**
 * Parses a decimal string (e.g. "450.00" or "12.5") into exact integer minor units (cents/paise).
 * Never uses IEEE 754 floating-point arithmetic.
 */
export function parseDecimalToMinor(value) {
    const trimmed = value.trim();
    const match = /^(-)?(\d+)(?:\.(\d{1,2}))?$/.exec(trimmed);
    if (!match) {
        throw new DecimalFormatError(`Invalid monetary decimal string: '${value}'`);
    }
    const negative = Boolean(match[1]);
    const whole = BigInt(match[2]);
    const frac = (match[3] ?? '').padEnd(2, '0');
    const minor = whole * 100n + BigInt(frac);
    return negative ? -minor : minor;
}
export function formatMinorToDecimal(minor) {
    const negative = minor < 0n;
    const abs = negative ? -minor : minor;
    const whole = abs / 100n;
    const frac = (abs % 100n).toString().padStart(2, '0');
    return `${negative ? '-' : ''}${whole}.${frac}`;
}
//# sourceMappingURL=decimal.js.map